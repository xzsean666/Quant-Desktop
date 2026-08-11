# External Integrations

版本字段是目标主版本。实施开始（`TASK-001`）时必须重新核对官方文档并锁定具体版本；如果发生主版本变化，先更新本文件和 ADR，再改代码。

## Next.js

Purpose：Web 管理后台、App Router、REST route handlers。

Official Documentation：https://nextjs.org/docs

Version：15.x target

Usage：`apps/web` 页面、server-only composition、`/api/v1` 路由。

Important notes：不要把 private key、AWS SDK 或 Prisma client 导入 client component；明确区分 server/client environment variables。

## TypeScript

Purpose：全项目类型系统。

Official Documentation：https://www.typescriptlang.org/docs/

Version：5.x target，`strict: true`

Usage：domain、use case、adapter、API DTO。

Important notes：类型不能替代运行时校验；外部 JSON 必须经过 Zod schema。

## Node.js

Purpose：Server runtime、脚本和测试。

Official Documentation：https://nodejs.org/docs/latest/api/

Version：22 LTS target

Usage：Next.js server、Prisma CLI、密钥和 seed 脚本。

Important notes：通过 `.nvmrc`/mise/CI 固定版本；生产不要使用不受支持的版本。

## PostgreSQL

Purpose：用户、授权、目录、机器、数据集、版本、审计和会话持久化。

Official Documentation：https://www.postgresql.org/docs/17/

Version：17 target

Usage：事务、唯一约束、状态和索引。

Important notes：UTC 时间；激活上限依赖事务隔离/锁；生产启用备份和最小数据库角色。

## Prisma

Purpose：TypeScript ORM、迁移和生成类型安全 client。

Official Documentation：https://www.prisma.io/docs

Version：6.x target

Usage：`prisma/schema.prisma`、repositories、migration。

Important notes：route 不得直接调用 Prisma；生产使用 `prisma migrate deploy`，不使用 `db push`。

## AWS SDK for JavaScript

Purpose：Server 侧访问 S3 和生成 presigned URL。

Official Documentation：https://docs.aws.amazon.com/sdk-for-javascript/

Version：v3 target，使用 `@aws-sdk/client-s3` 和 `@aws-sdk/s3-request-presigner`。

Usage：读取私有 Dataset Version 对象并生成短时效 GET URL。

Important notes：只在 server adapter 使用；bucket private；Desktop repo 禁止 AWS 依赖和 credential。

## MinIO

Purpose：本地/CI S3-compatible 测试服务。

Official Documentation：https://min.io/docs/minio/linux/index.html

Version：使用 Docker 固定镜像 tag，不能使用 floating `latest`。

Usage：开发和 integration test，不用于生产授权决定。

Important notes：测试必须覆盖 private bucket 和过期 URL；生产使用 AWS S3 或兼容的受控对象存储。

## Argon2

Purpose：管理员密码 hash。

Official Documentation：https://github.com/ranisalt/node-argon2#readme

Version：node-argon2 0.31.x target

Usage：注册/seed admin、登录校验。

Important notes：只存 hash，不记录密码；参数需在部署环境基准测试后固定。

## jose

Purpose：Ed25519 JWS 签名和验证辅助。

Official Documentation：https://github.com/panva/jose#readme

Version：6.x target

Usage：Server 生成 compact JWS；Desktop 使用 public key 验证（Desktop 为独立 repo）。

Important notes：固定 `alg`、`iss`、`aud`、`kid`；禁止接受算法降级或任意 issuer。

## Zod

Purpose：API、环境变量和管理表单的运行时 schema 校验。

Official Documentation：https://zod.dev/

Version：3.x target；bootstrap 时核对兼容版本

Usage：请求、响应、配置边界。

Important notes：未知写字段默认拒绝；错误映射为稳定 error code，不把 schema 内部结构泄露给客户端。

## Redis（后期）

Purpose：生产环境跨实例 rate limit 和未来短任务协调。

Official Documentation：https://redis.io/docs/latest/

Version：7.x target，MVP 可不启用

Usage：`activate`、`refresh`、`heartbeat`、`download` 的分布式限流。

Important notes：没有 Redis 的本地 fallback 不能被当作生产方案；启用前记录连接、故障和数据保留策略。

## Vitest

Purpose：unit/integration test runner。

Official Documentation：https://vitest.dev/guide/

Version：2.x target

Usage：domain rules、use cases、repositories 和 API handler 测试。

Important notes：测试固定时间、随机数和外部 adapter；禁止依赖真实生产 S3。

## Playwright

Purpose：管理后台关键用户流程的 browser E2E。

Official Documentation：https://playwright.dev/docs/intro

Version：1.x target

Usage：登录、创建 License、查看机器、Dataset 下载授权。

Important notes：E2E 使用隔离数据库和 MinIO，不能向真实 bucket 发请求。

## Docker Compose

Purpose：本地 PostgreSQL、MinIO 和可选 Redis。

Official Documentation：https://docs.docker.com/compose/

Version：Compose v2

Usage：一致的开发依赖服务。

Important notes：镜像使用固定 tag；不要把 secrets 写入 compose 文件。
