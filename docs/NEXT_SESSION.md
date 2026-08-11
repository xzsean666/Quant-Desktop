# Current Progress

## Completed

- 完成空仓库 Context Discovery。
- 将原始产品说明收敛为模块化单体架构。
- 创建 `Agent.md`、`docs/SPEC.md`、`docs/ARCHITECTURE.md`、`docs/API.md`、`docs/BUILD.md`、`docs/INTEGRATIONS.md`、`docs/DECISIONS.md`。
- 创建按依赖拆分的 `docs/TASKS.md` 和 Gemini Flash 3.6 执行提示词。

## Current State

- Git 仓库没有业务代码、依赖、数据库 schema、Docker 配置或测试。
- 文档定义了 MVP 的 API、数据模型、安全边界和实现顺序。
- 尚未获得任何实现任务的单独授权；当前没有可运行服务。

## Pending Tasks

1. 用户确认架构和 MVP 范围。
2. 按 `TASK-001` 初始化 pnpm/Next.js/TypeScript monorepo。
3. 完成数据库 schema、迁移和 seed。
4. 完成 Admin auth、Catalog、License、Dataset Download、Software Release 的 MVP。
5. 完成测试、部署配置和安全检查。

## Next Actions

1. 让执行模型只读取文档并执行 `TASK-001`，不要跨任务编码。
2. 每个任务完成后运行验收命令、更新本文件并创建本地 commit。
3. 在首次代码实现前锁定 `docs/INTEGRATIONS.md` 中的具体依赖 patch 版本。

## Risks

- 离线许可证在撤销后直到过期仍可能本地有效，这是非对称签名离线模型的固有限制。
- 激活并发控制若没有正确事务/唯一约束，会突破机器上限。
- 私钥、pepper、S3 secret 或 presigned URL 进入日志会造成严重泄露。
- 弱模型可能把 API route 写成直接 Prisma 调用，破坏模块边界。
- Redis 限流未接入前不能把单进程 fallback 当作生产安全措施。

## Unknown Questions

- 生产部署平台、域名和 secret manager 尚未确定。
- Desktop 最终支持的平台/架构和 public key 发布流程尚未确定。
- 是否需要用户自助注册、支付和多组织能力，留待 MVP 后确认。
- Dataset 上传是外部 CI、管理员 UI 还是独立运维脚本，尚未确定。
