# 策略模块升级规格

## 1. 产品范围

### 1.1 策略资产

一个策略资产由以下内容组成：

```text
StrategyAsset
  strategy_id              稳定 ID，不以文件名作为唯一标识
  name, version, author
  source_kind              IMPORTED_PYTHON | GENERATED_TEMPLATE
  source_path              本地相对路径，不能是任意绝对路径
  source_sha256            导入/生成内容的 hash
  source_text              只在本地保存；默认不上传
  template_id              生成策略使用的模板
  parameter_values         已校验的 JSON 参数快照
  requirements             允许的依赖及版本约束
  validation_status         NOT_CHECKED | PASSED | FAILED | BLOCKED
  lifecycle_status          DRAFT | VALIDATED | BACKTESTED | DEMO_READY | RUNNING | STOPPED | ERROR
  created_at, updated_at
```

Python 文件是用户提供的代码资产，不等于已经可信或可以启动的策略。每次保存都重新计算 hash；运行记录必须绑定 `source_sha256`、参数快照、数据集版本和引擎版本。

### 1.2 运行模式

| 模式 | 允许行为 | 默认限制 |
| --- | --- | --- |
| PREVIEW | 读取源文本、AST 摘要、参数说明、diff | 不导入、不执行、不触网 |
| VALIDATE | AST、契约、依赖、静态风险、受控 import probe、测试收集 | 子进程、临时目录、无交易、无 Live secret |
| BACKTEST | 固定 Dataset Version 回放并计算指标 | 子进程、无网络、不可下真实订单 |
| DEMO | 使用现有 Demo fixture/matching engine 试运行 | 不读取 Live secret，不访问真实 gateway |
| DRY_RUN | 连接经验证的仿真 gateway，可产生仿真委托 | 二次确认；不得标成 LIVE |
| LIVE | 真实 gateway 交易 | 明确二次确认、风险门禁、单 active connection |

`PREVIEW` 必须与 Python 解释器隔离。仅做 `ast.parse` 不代表代码安全；任何动态 import 或测试都视为执行，必须经过 `VALIDATE` runner。

## 2. Python 策略契约

### 2.1 推荐的 CTA 形态

首版以 vn.py CTA 策略为第一类适配器；实现前锁定具体 vn.py/vnpy_ctastrategy 版本。策略至少应声明：

- 一个公开策略类，继承已验证的 `CtaTemplate` 或项目策略 port。
- `author`、`parameters`、`variables`。
- `on_init`、`on_start`、`on_stop`、`on_bar` 或适配器约定的生命周期方法。
- `inited`/`trading` 等运行状态不能由 UI 伪造。
- 下单必须通过策略 context/order port，禁止直接访问 gateway、secret vault、数据库或浏览器 API。

对非 vn.py 文件只允许进入 `IMPORTED_PYTHON` 的“自定义适配器”流程；如果无法识别契约，状态为 `BLOCKED`，不能启动。

### 2.2 `example` 策略最低内容

仓库应提供一个仅作演示和测试的 example：

- 模板：Dual Thrust + EMA 趋势过滤 + ATR 风控。
- 参数：`lookback_window`、`k1`、`k2`、`ema_window`、`atr_window`、`atr_stop_multiplier`、`risk_per_trade`、`max_position`、`fixed_size`、`bar_interval`、`session_start`、`session_end`、`warmup_bars`、`slippage_ticks`、`commission_rate`、`enable_short`。
- 默认标的使用项目 Demo fixture 中可用的 instrument，不使用真实账户或网络数据。
- 明确使用已完成 bar，不读取未来 bar；信号在 bar close 计算，下一根 bar 或可配置执行时点下单。
- 参数声明可被 AST 识别、可生成 JSON schema、可在 UI 编辑，并由同一 schema 校验回测和运行参数。

example 不是投资建议，不得用其收益率作为产品承诺。

## 3. 导入流程

```text
选择 .py 文件
  -> 扩展名/大小/编码/路径检查
  -> source_sha256
  -> PREVIEW: ast.parse + 结构摘要
  -> import graph + requirements 检查
  -> 契约识别与参数 schema 提取
  -> 静态危险模式扫描
  -> VALIDATE 子进程 import probe
  -> pytest --collect-only / 项目 adapter tests
  -> 固定数据 BACKTEST
  -> DEMO smoke run
  -> 用户查看报告并保存版本
```

任何一步失败都产生稳定的 `ValidationIssue`，包含 `code`、级别、文件相对路径、行列、可读说明和修复建议。失败策略可以预览和编辑，不能启动。

### 3.1 文件检查

- 只接受 `.py` 单文件；MVP 不接受 zip、二进制、符号链接和隐式目录包。
- 默认最大源文件 1 MiB、最大行数 20,000；超限进入 `BLOCKED`。
- 使用 Python tokenizer/AST 识别编码和语法错误，不用正则替代语法解析。
- 路径必须位于用户策略工作区；拒绝 `..` 穿越、工作区外绝对路径和 symlink escape。
- 保存原文、hash 和导入时间；日志只显示 hash 前缀和相对路径。

### 3.2 静态检查

必须报告但不把所有命中都当作同一种错误：

- 禁止/高风险：`eval`、`exec`、`compile`、`__import__`、动态 `importlib`、`pickle`、`marshal`、`ctypes`、`subprocess`、`os.system`、shell 调用、任意 socket/HTTP、写工作区外文件、读取环境变量/secret。
- 依赖风险：未声明 import、未锁版本、native binary 依赖、不可用 Python 版本。
- 策略风险：缺少 warmup、使用未来字段、未处理空数据/NaN、无限循环、重复下单无幂等 key、没有撤单/停止处理、没有仓位上限、没有价格新鲜度检查。
- 质量警告：模块顶层副作用、全局可变状态、时间未注入、随机数未注入、裸 `except`、过宽类型和未声明参数。

静态扫描是风险提示，不是安全边界；最终安全依赖隔离 runner。

## 4. 运行隔离与安全

### 4.1 Runner 必须满足

- 以独立子进程运行，每次使用一次性临时工作目录和临时 Python 环境/已审核依赖集。
- `subprocess` 使用参数数组、`shell=False`、明确 `cwd`、最小化环境变量、独立 stdout/stderr；设置 wall-clock timeout，超时杀死进程组并回收。
- 无网络：Linux 优先 network namespace/容器网络禁用；Windows 使用受限作业/防火墙策略。做不到时只能显示“无法安全执行”，不能声称已隔离。
- 非 root 用户运行；限制 CPU 时间、地址空间、文件大小、进程数、打开文件数和输出字节数。`resource.setrlimit` 只在支持的平台启用，跨平台仍需 OS sandbox。
- 只挂载输入 Dataset 的只读副本和输出目录；策略不能看到工作区其他文件、license key、gateway secret、环境变量或宿主 socket。
- 关闭 pytest plugin 自动加载，固定 `PYTHONPATH`/import roots，禁止加载用户全局 site-packages。
- 结果使用版本化 JSON envelope，截断 stdout/stderr，过滤路径、token、secret、账户号和 presigned URL。

### 4.2 绝对禁止

不能通过删除 `__builtins__`、替换 `open`、正则过滤字符串或在同一 Node/Python 进程 `exec` 来宣称“沙箱”。Python 语言内的限制可被绕过；不可信代码必须交给操作系统级隔离。

## 5. 测试与验证报告

报告至少包含：

```text
validation_id, strategy_id, source_sha256, parameter_hash
parser: syntax_ok, python_version, line_count
contract: adapter, class, lifecycle_methods, parameters, variables
imports: declared, resolved, blocked, version_conflicts
static_findings: code, severity, location, message
tests: collected, passed, failed, skipped, duration
backtest: dataset_id/version/checksum, range, bars, trades, metrics, warnings
demo_smoke: order_count, rejected_count, max_position, events, duration
decision: PASS | PASS_WITH_WARNINGS | FAIL | BLOCKED
```

测试必须覆盖：语法错误、编码错误、缺少类/方法、未知参数、越界参数、缺失依赖、导入异常、超时、网络尝试、文件逃逸、重复请求、空数据、NaN、数据缺口、look-ahead bias、停止时撤单、仓位/资金/频率限制和 Demo/Live 隔离。

## 6. 可视化策略生成器

### 6.1 生成流程

```text
选择模板 -> 编辑参数 -> 实时校验 -> 查看策略逻辑摘要
  -> 查看生成代码和参数 diff
  -> 保存 draft + parameter_hash
  -> PREVIEW/VALIDATE/BACKTEST/DEMO
  -> 版本化发布到策略实例
```

UI 不直接拼接任意用户代码。生成器只接受白名单模板和 JSON 参数，使用确定性 renderer 生成 Python；同一模板、同一参数和同一 generator version 必须得到相同 hash。高级用户可以导入 Python，但导入代码不会自动变成可视化模板。

### 6.2 参数编辑器规则

- 每个字段显示：中文名称、机器名、类型、默认值、允许范围/枚举、单位、说明、来源指标、影响的信号/风控、示例、风险等级。
- `min/max/step` 只用于输入体验，最终由 runtime schema 再校验；涉及价格/数量必须按 instrument tick/min_volume/lot size 约束。
- 互斥和依赖必须可表达，例如 `fast_window < slow_window`、`stop_mode=ATR` 时必须填写 `atr_window` 和 `atr_multiplier`、`enable_short=false` 时不得生成空头订单。
- 参数分为 `signal`、`filter`、`risk`、`execution`、`data`、`backtest` 六组；运行中只读，修改生成新版本/新 run。
- 保存参数时记录 schema version、template version、generator version、parameter hash；报告中展示实际生效值。

## 7. 生产策略门禁

生成或导入的策略只有满足以下条件才允许 Live：

1. `validation_status=PASSED`，无阻断级问题。
2. 依赖来自审核清单且版本锁定；无未批准动态依赖。
3. 固定数据回测完成，数据集版本、手续费、滑点、乘数、时区和复权口径可追溯。
4. Demo smoke run 和至少一次停止/撤单测试通过。
5. 通过风险阈值：最大回撤、单笔风险、总仓位、日亏损、订单频率、连续错误次数均不超限。
6. Live active connection 已连接且账户/行情/交易通道健康；行情 stale 或账户快照过期时拒绝启动。
7. 用户看到源 hash、参数摘要、回测警告、风险阈值和模式，并完成二次确认。

回测盈利不是 Live 许可条件的充分证明；任何 look-ahead、未来函数、数据泄漏、过拟合或不可复现结果都应阻断或明确警告。

## 8. 现有项目映射

| 新能力 | 现有契约/模块 | 约束 |
| --- | --- | --- |
| 策略实例 | `StrategyRun` | 继续使用 `mode`、`connection_id`、`params`、heartbeat、status |
| 订单归因 | `Order.strategy_id/strategy_run_id` | 所有策略订单必填；未知归因使用 `UNASSIGNED` |
| Demo | `DemoMarketFixture`、`DemoMatchingEngine` | 无网络、确定性 seed、可重放 |
| 参数 | `StrategyRun.params` | 新增 schema/hash 元数据时保持旧字段兼容 |
| PnL | `PnlPoint`、`PnlCalculator` | 区分策略/账户、模式、已实现/未实现、费用和 stale |
| 页面 | `apps/web/app/strategies/page.tsx` | UI 只调用 application/store，不直接加载 Python |

## 9. 非目标

- 不在 License Server 保存策略源码、参数、订单或 PnL。
- 不承诺任意 Python 包都能被安全执行。
- 不在 MVP 做云端策略市场、多人协作、自动参数寻优、AI 自动生成生产策略或自动恢复 Live 下单。
- 不把回测结果直接转换为投资建议或保证收益。

## 10. 验收标准

- 可以导入一个合法 example，看到源码、类、参数、依赖、风险和测试报告。
- 语法错误、危险 import、超时、网络尝试和契约缺失均可定位且不能启动。
- 同一参数生成的策略 hash 稳定；修改任一参数能显示 diff，并重新验证。
- 至少三种模板可视化生成：趋势突破、均线交叉、网格/均值回归；每种模板参数说明完整。
- 回测能显示数据集版本、回溯长度、warmup、费用、滑点、交易次数、收益、回撤、Sharpe/Sortino（适用时）和警告。
- Demo、Dry Run、Live 数据和订单严格分区；Demo 无网络运行。
- UI 能处理 loading、empty、validation error、timeout、blocked、backtest complete、demo ready 和 Live confirmation 状态。
- 新增行为有单元、集成、E2E 测试；代码实现前先由用户授权对应任务。
