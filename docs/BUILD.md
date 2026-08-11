# Build and Operations Guide

状态：目标环境说明；代码尚未初始化

## 1. 版本基线

这是实施时要锁定的目标主版本，不是已安装依赖。`TASK-001` 必须核对官方文档、选择具体 patch，并提交 lockfile：

| 组件 | 目标版本 |
| --- | --- |
| Node.js | 22 LTS |
| pnpm | 10.x |
| Next.js | 15.x App Router |
| TypeScript | 5.x strict |
| PostgreSQL | 17 |
| Prisma | 6.x |
| AWS SDK for JavaScript | v3 |

如 bootstrap 时主版本已出现安全或兼容性变化，先更新 `docs/INTEGRATIONS.md`、`docs/DECISIONS.md` 和本表，再安装。

## 2. 开发环境

必需：Node.js、pnpm、Docker、Docker Compose、Git。推荐使用 `.nvmrc` 或 mise 固定 Node 版本。

本地服务：

- PostgreSQL：数据库和迁移测试。
- MinIO：S3 API 兼容的本地私有对象存储，仅用于开发/测试。
- Redis：初期可不启动；启用生产级 rate limit 前必须接入。

## 3. 安装与启动

实现 bootstrap 后，命令应保持如下语义：

```bash
pnpm install
docker compose up -d postgres minio
pnpm prisma generate
pnpm prisma migrate dev
pnpm db:seed
pnpm dev
```

默认本地地址建议：Web/API `http://localhost:3000`，PostgreSQL `localhost:5432`，MinIO API `localhost:9000`，MinIO console `localhost:9001`。

## 4. 检查与测试

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:e2e
pnpm build
```

每个任务至少运行与其范围相关的命令；跨模块任务必须运行完整 lint、typecheck 和 unit/integration test。没有测试的行为不能标记为完成。

## 5. 环境变量

变量名只能在 `.env.example` 和启动校验中定义。真实值不提交 Git。

```text
NODE_ENV
DATABASE_URL
APP_BASE_URL
SESSION_SECRET
LICENSE_KEY_PEPPER
MACHINE_HASH_SECRET
LICENSE_SIGNING_PRIVATE_KEY
LICENSE_SIGNING_KEY_ID
S3_ENDPOINT
S3_REGION
S3_BUCKET
S3_ACCESS_KEY_ID          # 仅 server/local；Desktop 项目不得出现
S3_SECRET_ACCESS_KEY      # 仅 server/local；Desktop 项目不得出现
S3_PRESIGN_TTL_SECONDS
REDIS_URL                 # 生产 rate limit 启用后必填
```

生产环境使用 secret manager 或 workload IAM role。`LICENSE_SIGNING_PRIVATE_KEY` 绝不能放入前端环境变量（Next.js `NEXT_PUBLIC_*`）。

## 6. 数据库流程

开发使用 `prisma migrate dev`；CI/生产只使用 `prisma migrate deploy`。迁移必须可重复应用、向后兼容，并在迁移 PR 中说明数据风险。生产迁移前做备份和回滚演练。禁止用 `db push` 代替正式迁移。

## 7. 构建与部署

建议使用多阶段 Docker image：安装依赖、生成 Prisma client、构建 Next.js standalone，再在无开发工具的运行时镜像启动。部署顺序：

1. 推送不可变 image tag。
2. 在独立 migration job 执行 `prisma migrate deploy`。
3. 启动 Web/API 实例，等待 `/api/health` 和 `/api/health/dependencies`。
4. 验证数据库、S3 private bucket、签名 key id 和 rate limit 配置。

生产必须启用 HTTPS、严格 CORS、安全 cookie、日志脱敏、数据库备份、S3 versioning/lifecycle 和监控告警。不要把 AWS credential 打进 image 或传给 Desktop。

## 8. 密钥与数据操作

首次部署前生成 Ed25519 key pair，记录 `kid`，将 private key 放入 secret manager，将 public key交给 Desktop 发布流程。轮换时先发布支持新旧 `kid` 的 Desktop，再切换 server 默认 key。

Dataset 上传由受控的 admin/server 流程完成；发布前校验 checksum、大小、时间范围和 storage key，发布后 Version 不得原地修改。
