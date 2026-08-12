# Quant Desktop E2E 与视觉测试包

日期：2026-08-12  
状态：测试规划与模型执行说明，未修改代码

本目录为 Quant Desktop 后续测试实施准备，包含：

- [01-TEST-PLAN.md](./01-TEST-PLAN.md)：E2E、视觉、数据质量、故障和交易所对接的统一测试规范。
- [02-TASK-BREAKDOWN.md](./02-TASK-BREAKDOWN.md)：按依赖关系拆成一次只做一个行为的细粒度任务，适合能力较弱的实现模型。
- [03-GEMINI-FLASH-3.6-PROMPT.md](./03-GEMINI-FLASH-3.6-PROMPT.md)：可复制给 Gemini Flash 3.6 的通用执行 prompt。

## 使用边界

当前交付只增加文档，不新增测试文件、不修改应用代码、不修改 package.json、锁文件、Docker、数据库或现有文档。之后实施时仍需遵守 `Agent.md`：先阅读上下文、先写测试、一次只执行一个任务，并在每个任务完成后人工验收。

测试目标是验证本地 Desktop 的 Demo/Live 安全边界、交易流程、数据质量、PnL、日志和 UI；License Server 只作为授权和软件更新边界验证，不把交易数据或凭据发送到 Server。

## 推荐执行顺序

先完成 `02-TASK-BREAKDOWN.md` 中的 TASK-001 至 TASK-004，再按功能链路执行 TASK-005 至 TASK-015，最后执行 TASK-016 至 TASK-021。每个任务完成后检查 `git diff`、测试证据和敏感信息，再放行下一个任务。

