# 策略模块升级文档

版本：1.0  
日期：2026-08-12  
状态：设计与任务拆分，未修改代码

## 目标

把现有策略页从“展示预置策略和启动/停止”升级为本地优先的策略工作台，支持：

- 导入单个 Python 策略文件，并在执行前完成文件、语法、依赖、契约和测试检查。
- 只读代码预览、导入报告、风险报告和测试结果；预览不能执行模块顶层代码。
- 提供一个可运行的 `example` CTA 策略，包含回溯窗口、指标、仓位、止损、交易时段和执行参数。
- 通过可视化参数表单组合成熟策略模板，所有参数可编辑、带说明和约束，生成可预览的 Python 文件。
- 对生成策略执行同一套验证、回测和 Demo 试运行流程，再允许用户明确确认进入 Dry Run 或 Live。
- 保留现有 `DEMO`、`DRY_RUN`、`LIVE` 隔离、策略订单归因和本地 secret 边界。

## 目录

1. [01-SPEC.md](./01-SPEC.md)：产品、架构、安全、数据契约、可视化策略生成器和验收标准。
2. [02-PARAMETER-CATALOG.md](./02-PARAMETER-CATALOG.md)：成熟模板及可视化参数字典，每个参数有类型、默认值、范围、作用和风险。
3. [03-TASK-BREAKDOWN.md](./03-TASK-BREAKDOWN.md)：交给低级模型的细粒度、可验收任务，一次只执行一个任务。
4. [04-GEMINI-FLASH-3.6-PROMPT.md](./04-GEMINI-FLASH-3.6-PROMPT.md)：交给 Gemini Flash 3.6 的完整执行 prompt。
5. [05-RESEARCH.md](./05-RESEARCH.md)：官方资料、调研结论和不应被模型误读的限制。

## 与现有项目边界

现有 `packages/trading` 已有 `StrategyRun`、`Order.strategy_id`、`StrategyRun.params`、Demo fixture/matching engine 和三种 session mode。本文档定义的是在这些契约之上增加策略文件生命周期与生成器，不重写现有交易引擎。

仓库的 `Agent.md` 明确规定：License Server 不执行策略、回测、行情处理、订单或 PnL；这些能力必须留在 Desktop 本机。实现不能修改现有 License Server API、Prisma schema 或把策略代码/参数上传云端。

## 推荐实施顺序

先实现只读解析和契约，再实现验证报告，然后接入 example 策略和 Demo 回测，最后做可视化生成器、策略页交互和 Live 门禁。任何导入策略都必须先通过验证和 Demo/Dry Run 验收，不能直接启动 Live。

## 使用说明

- 弱模型：严格按 `03-TASK-BREAKDOWN.md` 的任务 ID 逐个执行，并把每个任务的 prompt 与验收命令一并发送。
- Gemini Flash 3.6：使用 `04-GEMINI-FLASH-3.6-PROMPT.md`，每次只替换 `CURRENT_TASK`，先分析并等待授权再写代码。
- 人工验收：重点检查是否执行了未经授权的 Python、是否触网、是否泄露 secret、是否绕过 Demo/Live 门禁、是否产生未来数据和 look-ahead bias。
