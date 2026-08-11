# Quant License Server Architecture

版本：1.0
状态：待实现架构基线
日期：2026-08-11

## 1. 总体架构

采用单仓库、模块化单体（modular monolith）。部署单元初期只有一个 Next.js Web/API 服务、一个 PostgreSQL 和一个私有 S3 bucket。模块通过显式 TypeScript 接口通信，后续可以在不改变 HTTP 契约的情况下拆分服务。

```text
Admin Browser ──HTTPS──> Next.js Admin UI/API
Desktop ───────HTTPS───> Next.js REST API
                              │
                              ├── Application Use Cases
                              │       ├── License
                              │       ├── Catalog
                              │       ├── Dataset Download
                              │       └── Software Release
                              │
                              ├── Domain Rules (pure TypeScript)
                              ├── PostgreSQL Adapter (Prisma)
                              ├── S3 Adapter (presigned URL)
                              ├── Admin Session Adapter
                              └── Rate Limit Adapter
                                      │
                         PostgreSQL ──┴── Private S3
```

API route 是最外层适配器；它不包含业务规则，也不直接访问 Prisma 或 AWS SDK。`apps/web` 负责组合依赖，`packages/*` 负责可独立理解的领域或基础设施能力。

## 2. 目标目录

```text
apps/web/
  app/                         # Next.js 页面、布局和 route handlers
  components/                  # 只负责展示和表单交互
  lib/application/             # 用例编排
  lib/composition/             # server-only 依赖组装
packages/database/             # Prisma client、repositories、迁移辅助
packages/license/              # License/Machine/Feature 纯领域规则
packages/auth/                 # 密码、会话、角色和鉴权策略
packages/storage/              # S3 object/presign port 和 adapter
packages/shared/               # API schema、错误、ID、clock、日志类型
prisma/schema.prisma           # 唯一数据库 schema 来源
tests/unit/                    # 纯领域测试
tests/integration/             # PostgreSQL/S3/API 集成测试
tests/e2e/                     # 管理后台关键流程
scripts/                       # bootstrap、seed、密钥检查等脚本
```

## 3. 模块分解

| 模块 | 目的 | 输入 | 输出 | 依赖 | 责任边界 |
| --- | --- | --- | --- | --- | --- |
| `apps/web/app/api` | HTTP 适配 | Request、cookie、headers | Response | application、shared | 解析路由、调用用例、映射错误；不写业务规则 |
| `apps/web/lib/application/license` | 激活/刷新/心跳/状态用例 | 已校验 command、ports | DTO、领域错误 | license、database ports、clock | 编排事务和领域规则 |
| `apps/web/lib/application/catalog` | Product/Plan/Feature 管理 | Admin command | catalog DTO | database ports、auth | 管理目录，不计算交易能力 |
| `apps/web/lib/application/download` | 下载授权 | license/machine/dataset command | Download DTO | license、storage、database、rate limit | 检查权限、创建审计、生成 URL |
| `apps/web/lib/application/software` | Release 查询 | platform/version | Release DTO | database | 只返回已发布版本 |
| `packages/license` | 纯授权领域 | License、Plan、Feature、Machine value objects | decisions、signed payload input | shared（无 DB/HTTP） | 状态、过期、上限、feature 检查、payload 构造 |
| `packages/database` | 持久化适配 | repository interface 实现 | records/transactions | Prisma、PostgreSQL | 查询、事务、唯一约束、迁移 |
| `packages/storage` | 对象存储适配 | storage key、expiry | presigned URL | AWS SDK S3 | 私有 bucket 访问和 presign；不决定权限 |
| `packages/auth` | Admin 身份安全 | credentials、session token | principal、session | Argon2id、数据库 | 密码 hash、session cookie、RBAC |
| `packages/shared` | 跨模块契约 | unknown input/metadata | Zod schemas、errors、IDs | Zod | API DTO、错误码、时间和 request id 类型 |
| `apps/web/components` | 管理后台 UI | DTO、user actions | rendered UI、form commands | Next.js/React | 不包含服务端授权规则 |

依赖方向只能向内：`route -> application -> domain/ports -> adapters`。Domain 不依赖 Next.js、Prisma、AWS 或浏览器。

## 4. 核心数据模型

以下是逻辑模型；字段命名统一使用 snake_case 映射到数据库，TypeScript 使用 camelCase。

```text
users
  id, email(unique), password_hash, role, status, created_at, updated_at
admin_sessions
  id, user_id, token_hash(unique), expires_at, revoked_at, created_at, last_seen_at
products
  id, code(unique), name, status, created_at, updated_at
plans
  id, code(unique), name, status, created_at, updated_at
features
  id, code(unique), name, status, created_at, updated_at
plan_features
  plan_id, feature_id, created_at, unique(plan_id, feature_id)
licenses
  id, license_key_hash(unique), license_key_prefix, product_id, plan_id,
  status, max_machines, expires_at, created_at, updated_at
machines
  id, license_id, machine_hash, name, platform, app_version,
  last_seen_at, created_at, unique(license_id, machine_hash)
datasets
  id, code(unique), name, exchange, symbol, timeframe,
  storage_provider, status, created_at, updated_at
dataset_versions
  id, dataset_id, version, storage_key, size_bytes, checksum_sha256,
  start_time, end_time, status, created_at, unique(dataset_id, version)
download_logs
  id, license_id, machine_id, dataset_id, dataset_version_id,
  requested_at, expires_at, status, ip_hash, user_agent_hash, created_at
software_versions
  id, version, platform, architecture, download_url, sha256,
  mandatory, status, created_at, published_at
```

补充规则：所有主键使用不可预测 ID（例如 prefixed UUID/ULID）；删除优先采用状态停用；Dataset Version 一旦发布不可变；`ip_hash` 和 `user_agent_hash` 用于审计而非长期追踪原文。

## 5. 关键数据流

### 5.1 激活

```text
Request -> Zod parse -> rate limit
        -> HMAC(key) 查 License
        -> 校验 user/product/status/expiry
        -> HMAC(fingerprint)
        -> transaction: 查已有绑定或锁 License 并检查 max_machines
        -> snapshot Plan Features
        -> 构造 payload -> Ed25519 sign
        -> response + machine_id
```

同一 License + machine hash 的重复请求返回幂等结果。并发新机器请求依靠事务和数据库锁/序列化策略保证不会超限。

### 5.2 Refresh

验证 key 和 machine 绑定，重新读取当前状态和 Feature 快照，再签发新 payload。任何 `REVOKED`、`SUSPENDED`、过期状态返回明确错误，不签发旧 payload。

### 5.3 Heartbeat

验证 key 和 machine 绑定后，更新 `last_seen_at`、platform、app_version。更新失败应返回可识别错误，Desktop 继续使用本地许可证并稍后重试。

### 5.4 下载授权

```text
Request -> schema/rate limit
        -> license key + machine binding
        -> active + unexpired + FEATURE_DATA_DOWNLOAD
        -> dataset/version published and storage_key present
        -> transaction: create download_log(status=AUTHORIZED)
        -> S3 adapter presign(storage_key, <=1800s)
        -> update status=URL_ISSUED
        -> return download_id + URL + expires_in
```

若 presign 失败，审计记录标记 `FAILED`，不返回部分响应。Server 不读取或转发对象内容。

## 6. 签名许可证格式

使用 Ed25519 JWS（compact serialization）。payload 至少包含：

```json
{
  "iss": "quant-license-server",
  "aud": "quant-desktop",
  "jti": "LIC_xxx:MAC_xxx:timestamp",
  "license_id": "LIC_xxx",
  "product": "QUANT_DESKTOP",
  "plan": "PRO",
  "machine_id": "MAC_xxx",
  "features": ["FEATURE_BACKTEST", "FEATURE_DATA_DOWNLOAD"],
  "iat": "2026-08-11T00:00:00Z",
  "exp": "2027-08-11T00:00:00Z",
  "kid": "license-signing-key-2026-01"
}
```

`kid` 允许未来密钥轮换。Server 私钥只在 server runtime secret 中；Desktop 发布包只内置 public key 和允许的 issuer/audience。

## 7. API 设计规则

- 前缀固定为 `/api/v1`，完整契约见 `docs/API.md`。
- 成功响应使用明确 DTO；错误响应统一为 `{ error: { code, message, request_id, details? } }`。
- HTTP 状态码：400 输入错误、401 未认证/密钥无效、403 无权限/状态禁止、404 不存在、409 冲突、429 限流、500/503 服务故障。
- 每个 Desktop mutation 支持 `Idempotency-Key`，至少 activate 和 download 记录 request id。
- 服务端时间为唯一可信时间源；客户端时间只作为展示信息。

## 8. 安全边界

- Route handler、Admin UI 和 Desktop API 共享进程但共享代码必须经过 server/client 边界检查。
- `packages/storage` 只能接收已授权的 storage key；调用者不能传入 bucket 或任意 URL。
- 所有 secret 通过环境变量或 secret manager 注入，并在启动时校验存在性。
- 日志脱敏：license key、fingerprint、signed token、presigned URL、密码和 AWS 错误详情不得原样记录。

## 9. 故障语义

| 故障 | API 行为 | Desktop 行为 |
| --- | --- | --- |
| Database 不可用 | 503 + request id | 使用已有本地签名许可证；下载稍后重试 |
| S3 presign 失败 | 503，写失败审计 | 不开始下载 |
| Heartbeat 失败 | 503/429 | 不阻止本地运行 |
| License 已撤销 | 403 | Refresh 失败；离线 payload 直到过期仍可能有效 |
| presigned URL 过期 | S3 403 | 重新调用 download API |

## 10. 关键决策摘要

详见 `docs/DECISIONS.md`。当前不可变约束为：模块化单体、Plan-Feature 关系授权、Ed25519 离线签名、key/fingerprint hash、Server-side S3 presign、Dataset Version 不可变。
