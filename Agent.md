# Quant License Server Agent Instructions

本文件是所有 AI 工程代理的仓库级规则。项目当前是文档基线，尚未有可运行代码。

## 开始任何任务前

按以下顺序读取完整上下文：

1. `Agent.md`
2. `docs/SPEC.md`
3. `docs/ARCHITECTURE.md`
4. `docs/BUILD.md`
5. `docs/INTEGRATIONS.md`
6. `docs/DECISIONS.md`
7. `docs/NEXT_SESSION.md`
8. 与当前任务直接相关的 `docs/API.md`、`docs/TASKS.md`

不要依赖聊天记录、隐藏记忆或未记录的假设。如果文档和任务描述冲突，先指出冲突并停止编码。

## 工作流

严格使用以下顺序：

0. Context Discovery：读取上下文，说明现状、缺口和风险，不写实现代码。
1. Architecture Design：确认模块边界、数据流、接口和决策。
2. Documentation：先更新受影响的文档。
3. Context Handoff：更新 `docs/NEXT_SESSION.md`。
4. Implementation：只有在用户明确授权当前任务实现后才能修改代码。
5. Review & Refactoring：运行测试并检查边界、依赖方向、安全性和可维护性。

每次开始工作时，先向用户说明当前步骤、目的和预期输出。每个实现任务只做一个 `docs/TASKS.md` 中的任务，不顺手重构其他区域。

## 产品边界

Server 是 Quant Desktop 的 Control Plane，只负责：

- User、Admin、License、Machine、Product、Plan、Feature
- Dataset、Dataset Version、Download Authorization、Software Release
- 审计、管理后台和授权 API

Server 不负责 Strategy、Backtest、Dry-Run、Live Trading、Market Data Processing、PnL、订单或交易账户。Desktop 是计算和交易中心。

## 不可违反的安全规则

- Desktop 永远不能获得 AWS Access Key、Secret Key、Session Token 或 IAM 权限。
- S3 bucket 必须是 private；Desktop 只能使用 Server 返回的短时效 presigned URL。
- License 原文只在创建/发放时短暂存在，数据库只保存带 pepper 的 HMAC-SHA-256 hash 和可展示的 prefix。
- Machine fingerprint 只在请求内存中处理，数据库只保存 server-side hash。
- License 签名使用非对称密钥。私钥只来自运行时 secret，不能进入 Git、前端 bundle 或 Docker image。
- 许可证撤销无法被离线客户端即时感知；Heartbeat/Refresh 是最佳努力同步，不能让短暂 Server 故障阻止已签名许可证本地运行。
- 所有外部输入必须在 API 边界验证。错误响应不能泄露密钥、内部堆栈或 S3 凭证。

## 代码结构规则

目标目录结构见 `docs/ARCHITECTURE.md`。API route 只负责 HTTP 适配和鉴权，不得直接调用 Prisma 或 AWS SDK。业务用例依赖显式接口，数据库和 S3 通过 adapter 注入。

禁止：

- 将 `PRO = ...` 等套餐能力硬编码到代码分支。
- 新建没有单一职责的 `utils`、`manager`、`service` 大杂烩文件。
- 为未列入当前任务的功能添加依赖或 API。
- 在一个任务中同时修改 schema、UI、部署和无关重构。

## 交付规则

完成任务时必须报告：

- 修改的文件及原因
- 实现摘要
- 测试/检查命令及结果
- 未解决问题和风险
- `docs/NEXT_SESSION.md` 的更新内容

有意义的里程碑创建一个本地 commit，禁止自动 push，禁止改写历史。Commit message 使用 `feat: ...`、`fix: ...`、`docs: ...` 等清晰前缀。

## 当前起点

仓库没有既有代码。实施应从 `TASK-001` 开始，并按任务依赖顺序推进。任何实现前，先获得用户对架构和当前任务的明确授权。
