# Incremental Implementation Tasks

本清单按弱模型可稳定执行的粒度拆分。每个任务只解决一个可验收问题；任务之间按顺序执行，除非文档明确允许。每个任务完成后必须：运行验收命令、更新 `docs/NEXT_SESSION.md`、创建一个本地 commit，并向用户报告结果。

## 执行总规则

- 一次只领取一个 TASK ID。
- 开始前重新读取 `Agent.md` 和相关文档，先列出将改动的文件。
- 没有用户对该 TASK 的授权，不写代码。
- 不在任务中加入未列出的功能、依赖或重构。
- 先写测试/契约，再写最小实现；测试失败时只修当前任务。
- 完成条件是验收项全部通过，不是“代码能编译”。

## Phase 0：Bootstrap

### TASK-001：初始化 monorepo 和开发脚本

目标：建立 Next.js + TypeScript + pnpm workspace 的最小可启动骨架。

改动范围：`package.json`、`pnpm-workspace.yaml`、`apps/web`、`packages/*` 空入口、`tsconfig`、`.env.example`、`.gitignore`、`docker-compose.yml`、基础 README。

依赖：无。验收：`pnpm install`、`pnpm dev`、`pnpm lint`、`pnpm typecheck`、`pnpm build` 成功；不要创建业务路由。

### TASK-002：建立 shared contracts 和错误模型

目标：实现 API error code、request id、时间和 ID 的共享类型及 Zod 基础 schema。

改动范围：`packages/shared` 及其单元测试。

依赖：TASK-001。验收：未知写字段被拒绝；错误能稳定映射到 HTTP 状态；测试覆盖边界输入。

### TASK-003：建立 Prisma schema、迁移和 seed

目标：实现 `docs/ARCHITECTURE.md` 的核心表、索引、唯一约束和最小 catalog seed。

改动范围：`prisma/schema.prisma`、迁移、`packages/database`、seed 脚本。

依赖：TASK-001。验收：全新 PostgreSQL 可 migrate；seed 创建 `QUANT_DESKTOP`、FREE/PRO/ENTERPRISE 和 Feature 关系；没有原始 key 字段；schema test 通过。

## Phase 1：基础安全与管理

### TASK-004：环境变量启动校验

目标：启动时验证必需配置，并区分 server-only 与 client-safe 变量。

改动范围：`packages/shared` config schema、`apps/web/lib/composition`、`.env.example`、测试。

依赖：TASK-002。验收：缺失 private key、pepper、database 或 S3 配置时 server 明确失败；secret 不出现在错误和日志。

### TASK-005：管理员密码和会话

目标：实现 Argon2id password hash、opaque session、cookie 和 logout/revoke。

改动范围：`packages/auth`、`packages/database` session repository、auth API、unit/integration tests。

依赖：TASK-003、TASK-004。验收：密码不落日志/数据库原文；过期/撤销 session 不能访问 admin API；cookie 属性正确。

### TASK-006：Admin RBAC middleware

目标：实现 `ADMIN`/`OPERATOR` 权限检查和统一 401/403 响应。

改动范围：`packages/auth`、admin route adapter、测试。

依赖：TASK-005。验收：破坏性操作只允许 ADMIN；无 session 和低权限请求均被拒绝；route 不直接查询 Prisma。

## Phase 2：Catalog

### TASK-007：Product/Plan/Feature 查询和管理用例

目标：提供目录的 repository、use case 和 admin API。

改动范围：`packages/database`、`apps/web/lib/application/catalog`、`apps/web/app/api/v1/admin`、contracts/tests。

依赖：TASK-003、TASK-006。验收：code 唯一；Plan-Feature 可增删；引用中的 Feature/Product 不能被静默删除。

### TASK-008：Catalog 管理页面

目标：实现最小可用的 Product、Plan、Feature 页面和表单。

改动范围：`apps/web/app/(admin)`、`apps/web/components`、E2E tests。

依赖：TASK-007。验收：管理员可查看和编辑目录；表单错误可见；页面不自行实现权限判断或业务规则。

## Phase 3：License Domain 和管理

### TASK-009：License/Feature 纯领域规则

目标：实现状态、过期、feature entitlement、machine limit 和 payload input 的纯函数/对象。

改动范围：`packages/license`、unit tests。

依赖：TASK-002。验收：不依赖 Prisma/Next.js/AWS；覆盖所有状态和边界时间；Plan code 不出现在业务分支中。

### TASK-010：License key 和 machine hash

目标：实现随机 key 生成、prefix、peppered HMAC hash、恒时比较和 fingerprint normalization。

改动范围：`packages/license` 或明确的 security module、tests。

依赖：TASK-004、TASK-009。验收：原文只返回生成调用方一次；数据库 adapter 只收到 hash；相同输入稳定、不同输入不可预测；敏感值不进日志。

### TASK-011：License 管理用例和 Admin API

目标：管理员创建、列表、查看、延期、暂停、撤销和 reset machine。

改动范围：license application、repositories、admin routes、API tests。

依赖：TASK-007、TASK-009、TASK-010。验收：状态转换受约束；创建响应只显示一次 key；所有破坏性动作有权限和审计。

### TASK-012：License 管理页面

目标：提供 licenses、license detail、machines、activations 的最小后台页面。

改动范围：admin pages/components、E2E tests。

依赖：TASK-011。验收：可查看状态/到期/机器数/Feature；revoke/suspend/extend 有确认和错误状态；不显示 key hash。

## Phase 4：Desktop License API

### TASK-013：Ed25519 signer 和 payload schema

目标：实现固定 alg/iss/aud/kid 的 JWS 签名 adapter 和 payload 校验。

改动范围：server-only signing module、shared schema、unit tests。

依赖：TASK-004、TASK-009。验收：有效签名可用 public key 验证；过期、错误 audience、错误 kid、算法降级均失败；private key 不进入 client bundle。

### TASK-014：Activate 用例与并发事务

目标：实现首次/重复激活、机器上限、事务和幂等键。

改动范围：license application、database repositories/transaction、API route、integration tests。

依赖：TASK-010、TASK-013。验收：同机重复不增加计数；并发新机不会突破上限；无效/过期/暂停/revoked 状态返回正确错误码。

### TASK-015：Refresh、Heartbeat、Status、Deactivate

目标：完成剩余 Desktop license API。

改动范围：application use cases、routes、tests、`docs/API.md` 字段补全。

依赖：TASK-014。验收：refresh 读取最新 Feature 快照；heartbeat 只更新状态；deactivate 只解绑指定机器；短暂服务故障语义符合 SPEC。

### TASK-016：License API rate limit 和审计

目标：为 activate/refresh/heartbeat/download 建立 RateLimit port、development adapter 和审计日志。

改动范围：shared/application、adapter、tests、日志脱敏检查。

依赖：TASK-015。验收：429 格式稳定；key/fingerprint/token/URL 不出日志；生产配置缺 Redis 时有明确启动警告或拒绝启动策略。

## Phase 5：Dataset 与 S3

### TASK-017：Dataset/Version repository 和管理用例

目标：创建 Dataset、创建不可变 Version、发布/停用和元数据校验。

改动范围：schema migration（如需）、database repositories、application、admin API、tests。

依赖：TASK-003、TASK-006。验收：version 在 dataset 内唯一；发布后 storage key/checksum/size/time range 不可变；非法状态转换被拒绝。

### TASK-018：S3 storage adapter

目标：实现 server-only S3 client、private object 检查和 presign port。

改动范围：`packages/storage`、MinIO integration tests、env docs。

依赖：TASK-004。验收：只允许配置 bucket 内的 storage key；TTL 被限制在 600-1800 秒；不向调用方暴露 credential；失败可分类。

### TASK-019：Download authorization API

目标：实现权限检查、下载审计、presign、失败回滚语义。

改动范围：download application、route、repositories、integration tests。

依赖：TASK-013、TASK-016、TASK-017、TASK-018。验收：无 Feature/无绑定/未发布版本均拒绝；成功返回 `download_id`、URL、TTL、checksum；Server 不代理文件流；审计记录完整。

### TASK-020：Dataset 页面和下载审计页面

目标：实现 Dataset/Version 管理和下载日志查询页面。

改动范围：admin pages/components、E2E tests。

依赖：TASK-017、TASK-019。验收：可创建/发布/停用版本；可按 License、Machine、Dataset、时间、状态查询日志；不可编辑已发布版本关键字段。

## Phase 6：Software Release 与运行质量

### TASK-021：Software release API 和管理

目标：实现 release CRUD、publish、latest 查询和 checksum 校验字段。

改动范围：database/application/routes/admin UI/tests。

依赖：TASK-006。验收：latest 只返回匹配平台的已发布最高版本；未发布版本不可被 Desktop 查询；sha256 格式校验。

### TASK-022：健康检查、结构化日志和 request id

目标：实现应用/数据库/S3 分层健康检查和脱敏 JSON 日志。

改动范围：health routes、logging adapter、tests、deployment docs。

依赖：TASK-018。验收：依赖故障可区分；每个 API 有 request id；日志不包含敏感字段。

### TASK-023：安全与 API 集成回归

目标：运行 OWASP 基础检查、依赖审计、API contract tests 和关键失败场景回归。

改动范围：CI workflow、tests、必要的小修复。

依赖：TASK-016、TASK-019、TASK-021、TASK-022。验收：lint、typecheck、unit、integration、E2E、build、audit 全通过；不扩大 scope。

### TASK-024：生产部署和备份演练

目标：提供 Docker image、migration job、healthcheck、secret 说明、数据库/S3 备份和恢复 runbook。

改动范围：Dockerfile、compose/部署 manifests、scripts、`docs/BUILD.md`。

依赖：TASK-023。验收：无 secret 的 image 可构建；生产只运行 migrate deploy；健康检查可用；完成一次隔离环境恢复演练。

## Phase 7：Post-MVP（不要提前实现）

### TASK-101：Redis 分布式 rate limit

前置：TASK-024。必须先更新 ADR，定义故障策略和 key retention，再实现 adapter 和集成测试。

### TASK-102：Plan-Dataset entitlement 与配额

前置：产品明确商业规则。新增关系表和额度消费事务，不在现有 Feature 判断中偷偷加入规则。

### TASK-103：用户自助注册、支付和组织

前置：产品和合规需求确认；单独设计身份、账单和组织边界。
