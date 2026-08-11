# Quant License Server Specification

版本：1.0
状态：架构与实施基线
日期：2026-08-11

## 1. 系统目的

Quant License Server 是 Quant Desktop 的远程 Control Plane。它验证用户的许可证和机器绑定，签发可离线验证的签名许可证，为有权限的数据集生成短时效 S3 下载 URL，并提供管理后台、审计和软件版本信息。

Server 不执行用户策略、回测、仿真交易或实盘交易，也不代理 S3 文件流。

## 2. 术语

- Product：可授权的软件产品，例如 `QUANT_DESKTOP`。
- Plan：套餐，例如 `FREE`、`PRO`、`ENTERPRISE`。
- Feature：能力代码，例如 `FEATURE_DATA_DOWNLOAD`。
- License：某个用户对某个 Product 的授权记录。
- Machine：由 server hash 后的 Desktop machine fingerprint。
- Dataset：可下载数据的逻辑集合。
- Dataset Version：不可变、可复现的 Dataset 具体版本。
- Download Authorization：一次短时效下载许可和审计记录。

## 3. 范围

### 3.1 MVP 必须支持

1. 管理员登录、会话撤销和最小角色控制。
2. Product、Plan、Feature、Plan-Feature 的管理。
3. 管理员创建、查看、延期、暂停、撤销 License。
4. 生成随机 License key；数据库不保存原文。
5. Desktop 激活、刷新、心跳、状态查询和解绑机器。
6. 每个 License 的机器上限和幂等激活。
7. Ed25519 签名许可证，Desktop 可离线验证。
8. Dataset 和不可变 Dataset Version 的管理。
9. 检查 License、Machine、Feature、Dataset 状态并生成 S3 presigned URL。
10. 下载审计记录：License、Machine、Dataset、Version、时间、IP、状态。
11. Software release 元数据查询。
12. 输入校验、统一错误格式、结构化日志、基础 rate limit 和健康检查。

### 3.2 明确不在 MVP

- 用户自助注册、支付、发票、优惠券和计费系统。
- 细粒度的计划-数据集配额、月度带宽计费和下载配额。
- Redis 任务队列、异步数据处理和上传编排。
- Server-side 回测、行情转换、交易执行或策略存储。
- 多区域部署、复杂 SSO、组织层级和企业审计导出。

## 4. 功能需求

### 4.1 管理员与用户

- Admin 必须使用服务端会话 cookie；密码使用 Argon2id hash。
- 角色至少包含 `ADMIN` 和 `OPERATOR`。破坏性操作（撤销、删除版本、密钥配置）需要 `ADMIN`。
- 用户状态至少包含 `ACTIVE`、`SUSPENDED`、`DISABLED`。

### 4.2 Product、Plan、Feature

- Product `code` 全局唯一且稳定；名称可变。
- Plan 通过 `plan_features` 关联 Feature，权限判断只能读取关系。
- Feature `code` 全局唯一；删除前必须确认没有有效引用。
- MVP 的 Dataset 权限先检查 `FEATURE_DATA_DOWNLOAD` 和 Dataset/Version 状态；细粒度 entitlement 留给后续 ADR。

### 4.3 License

- License 状态：`ACTIVE`、`EXPIRED`、`REVOKED`、`SUSPENDED`。
- 只有 `ACTIVE` 且未过期的 License 可以激活、刷新和申请下载。
- 创建时必须指定 Product、Plan、`max_machines >= 1` 和 `expires_at`。
- 创建接口返回一次原始 key；之后任何接口都不能返回原始 key。
- key 的可读 prefix（例如 `QT-PRO`）仅用于人工识别，不能作为套餐或权限判断依据。
- License key 验证使用带 pepper 的恒时比较。

### 4.4 Machine Activation

- 请求包含 `license_key`、`machine_fingerprint`、`platform`、`app_version`。
- 同一 License + 同一 machine fingerprint 重复激活必须幂等，更新 `last_seen_at` 和客户端元数据。
- 新机器激活必须在事务中检查上限并创建绑定；并发请求不能突破上限。
- 激活成功返回签名许可证和 machine 标识。签名 payload 必须绑定 License、Product、Plan、Machine、Feature 快照和过期时间。
- 解绑只删除指定 machine 的绑定，不自动撤销 License。

### 4.5 离线许可证、刷新和心跳

- Desktop 使用内置 public key 验证签名和 `aud/product/machine/exp`。
- Server 故障不能阻止已合法签名的本地许可证继续运行。
- Refresh 必须重新读取当前 Plan/Feature 快照；被撤销、暂停或过期的 License 不得签发新签名。
- Heartbeat 只更新 `last_seen_at`、平台和版本；失败是可重试错误，不改变本地许可状态。

### 4.6 Dataset 和下载授权

- Dataset Version 创建后 `storage_key`、checksum、大小和时间范围不可变。
- 禁止对外暴露 bucket policy 或永久对象 URL。
- Download 请求必须验证 License、Machine、Feature、Dataset、Version，并记录审计。
- URL 默认有效期 1800 秒，范围允许 600-1800 秒；到期后 Desktop 重新申请。
- Server 只保存 `download_id` 和审计字段，不保存完整 presigned URL。

### 4.7 Software Release

- Release 包含版本、平台、架构、下载地址、SHA-256、是否强制升级和启用状态。
- `/api/v1/software/latest` 只返回已发布且匹配平台的最高版本。

## 5. 非功能需求

- 安全：默认拒绝、最小权限、HTTPS、secret 不入库/不入镜像、私有 S3、rate limit。
- 一致性：激活上限、License 状态变更和下载审计使用数据库事务。
- 可用性：健康检查可区分应用、数据库和 S3；短时 Server 故障不影响离线 Desktop。
- 可观测性：JSON 日志包含 request id、路由、结果和耗时，不包含 key、fingerprint 或 URL。
- 性能：普通授权 API 在单实例本地环境 p95 < 300ms；presign 不下载文件。
- 可维护性：TypeScript strict、Zod 边界校验、单元测试覆盖领域规则、集成测试覆盖事务和 API。
- 可复现：回测数据必须通过 Dataset Version + checksum 标识。

## 6. 用户场景与验收

### 场景 A：管理员发放 PRO 许可证

管理员选择 Product、Plan、有效期和机器上限，系统生成 key 并只显示一次。数据库中找不到原始 key，审计中可追踪创建者。

### 场景 B：Desktop 首次激活

有效 key 和机器指纹通过 API 激活，服务端绑定机器并返回签名许可证。重复请求得到同一绑定而不会增加机器数。

### 场景 C：离线启动

Desktop 无法访问 Server 时使用本地 `license.dat` 验证签名、产品、机器和过期时间；验证失败才阻止运行。

### 场景 D：有权限的数据下载

有效 License 的已绑定 Machine 申请 Dataset Version，服务端检查 `FEATURE_DATA_DOWNLOAD`，创建审计记录并返回 1800 秒内过期的 URL。Desktop 直接访问 S3。

### 场景 E：被撤销许可证

撤销后 Refresh、Heartbeat 的授权状态反映为不可用，新的激活和下载被拒绝；已有本地签名许可证在其过期前仍可能离线运行，这是设计限制。

## 7. 约束与假设

- Desktop 与 Server 是两个独立仓库，通过稳定 HTTPS API 通信。
- Server 使用 PostgreSQL；S3 是生产对象存储，MinIO 仅用于本地开发/测试。
- License signing key pair 在部署前生成并通过 secret manager 注入。
- MVP 采用单租户 Product catalog；多组织模型不应提前实现。
- 所有时间存储和传输使用 UTC ISO-8601。

## 8. 完成标准

只有当 `docs/TASKS.md` 的当前阶段验收项、自动化测试、类型检查、lint、迁移和安全检查全部通过，才可把该阶段标记为完成，并更新 `docs/NEXT_SESSION.md`。
