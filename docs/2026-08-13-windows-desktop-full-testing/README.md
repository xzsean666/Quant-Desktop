# Windows Desktop 全流程测试文档包

日期：2026-08-13  
状态：测试设计与执行委托文档；本次只新增文档，不修改代码。

## 文档用途

本目录把 Quant Desktop 的完整验收拆成三种可直接使用的资料：

- [01-TEST-PLAN.md](./01-TEST-PLAN.md)：模拟用户在 Windows 安装、启动、交易和退出的全流程测试方案，包含内置 Python/vn.py 引擎互动、截图、日志、故障和安全验收。
- [02-TASK-BREAKDOWN.md](./02-TASK-BREAKDOWN.md)：给能力较弱模型的一次一任务清单。每项任务都有前置依赖、允许修改范围、操作步骤、验收断言和证据要求。
- [03-GEMINI-FLASH-3.6-PROMPT.md](./03-GEMINI-FLASH-3.6-PROMPT.md)：交给 Gemini Flash 3.6 的执行提示词模板。每次只填一个 `WDT-xxx` 任务；发现产品问题时按授权执行修复、回归和留证。

## 使用顺序

1. 先由人工确认 [01-TEST-PLAN.md](./01-TEST-PLAN.md) 的环境、风险和测试账号均为隔离的假数据。
2. 将 [02-TASK-BREAKDOWN.md](./02-TASK-BREAKDOWN.md) 的 `WDT-001` 至 `WDT-040` 按顺序交给低级模型，一次只执行一个任务。
3. 需要模型实施或修复代码时，复制 [03-GEMINI-FLASH-3.6-PROMPT.md](./03-GEMINI-FLASH-3.6-PROMPT.md)，填入当前任务和明确授权。
4. 每个任务结束后人工检查 `git diff`、截图、trace、脱敏日志、引擎事件和真实命令结果，再放行下一项。

## 重要边界

- 当前交付不声称测试已经执行，也不把仓库中已有历史测试报告当作 Windows 安装包验收证据。
- 必须使用 Windows 11 x64 clean VM 或等价隔离机验证安装器；Linux/macOS 构建成功不能替代 Windows 安装结果。
- `DEMO_VNPY/PAPER_LOCAL` 使用内置 vn.py engine、`vnpy_paperaccount` 和 `LocalFixtureGateway`，应断网可运行；`LocalFixtureGateway` 只提供行情，不得成为第二套撮合器。
- 不连接真实交易所、券商、CTP/TTS/XTP/IB 账户，不使用真实 secret，不发送真实订单。
- 发现问题时，当前文档只定义修复和回归流程；本轮不会直接修改代码。

## 证据目录约定

每次执行使用独立目录，不覆盖前一轮：

```text
artifacts/windows/<run-id>/
  00-environment.txt
  01-installer/
  02-screenshots/
  03-engine-events.jsonl
  04-logs-redacted/
  05-traces/
  06-defects/
  07-report.md
```

`run-id` 格式建议为 `YYYYMMDD-HHMM-<commit>-<vm-id>`。所有文件先做 secret 扫描，再交付或上传。
