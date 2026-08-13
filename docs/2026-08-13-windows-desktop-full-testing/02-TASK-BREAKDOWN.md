# Windows Desktop 全流程测试任务拆分

目标：把一次完整的 Windows 安装后测试拆成低级模型可以准确执行、准确报告和准确修复的最小任务。每次只交付一个 `WDT-xxx`，完成后必须人工检查，再进入下一个任务。

## A. 低级模型通用规则

1. 开始前完整读取 `Agent.md`、本目录 `README.md`、`01-TEST-PLAN.md`，以及当前任务依赖的 `docs/windows-desktop-packaging/*`、`docs/desktop-upgrade/*`、相关源码和测试。
2. 先运行 `git status --short`，保留用户已有修改；然后只输出理解、范围、依赖、最小文件清单、命令、证据和风险，等待任务授权。
3. 一次只执行当前 `WDT`。任务没有明确授权时只能分析，不能改代码；本目录文档不授权任何实现。
4. 先建立会失败的测试/断言，再实现最小 harness 或修复；禁止修改产品逻辑来掩盖失败。
5. 只修改当前任务允许的文件；需要新增依赖、跨模块改动、数据库 schema、IPC 协议或 UI 大改时停止并报告。
6. 不连接真实交易所、券商、CTP/TTS/XTP/IB，不使用真实账号或 secret，不发送真实订单，不访问生产网络。
7. 使用 `TEST_SEED=20260813`、`TEST_NOW=2026-08-13T01:30:00.000Z`、固定 fixture 和本地 fake gateway。禁止当前时间、随机值、固定 `sleep`、开发者本机数据。
8. 浏览器操作必须是真实点击、输入、选择、确认、刷新、关闭和重启；优先 role/label/test id locator，不使用坐标和脆弱 CSS。
9. 每个用户动作按 `RUN-<task>-<step>` 编号并截图；关键 engine 动作保存脱敏 JSONL 事件，失败保留 trace、日志、网络摘要。
10. 不用 `skip`、`only`、空断言、宽泛 truthy、盲目更新快照或删除失败证据。不能把 mock 或开发服务器结果说成 Windows clean VM 结果。
11. 发现产品缺陷时：保留失败证据 -> 建立 `DEF-YYYYMMDD-NNN` -> 只在获授权的修复任务中修改 -> 运行目标回归和完整回归。
12. 每次结束报告真实运行的命令和 `PASS/FAIL/BLOCKED/NOT RUN`；没有运行的命令不能写通过。

## B. 允许修改范围

| 类别 | 允许路径 |
| --- | --- |
| 测试配置和 fixture | `tests/**`、`playwright.config.ts`、必要的测试脚本 |
| Desktop harness | `apps/desktop/**`、`packages/desktop-runtime/**`，仅限任务列出的文件 |
| Python engine 测试 | `runtime/python/tests/**`、测试专用 fixture；生产 engine 只有明确修复任务才能改 |
| Windows 安装验证 | `tests/desktop/installer/**`、`scripts/desktop/**` 测试入口、`.github/workflows/**` 按任务授权 |
| 文档和报告 | `docs/2026-08-13-windows-desktop-full-testing/**`、任务指定的 handoff |

不允许顺手改 License Server API、Prisma schema、生产交易语义、依赖版本或无关 UI。

## C. 证据格式

每项任务使用独立目录 `artifacts/windows/<run-id>/<task-id>/`，至少包含：

```text
00-understanding.txt
01-environment.txt
02-screenshots/
03-engine-events.jsonl
04-logs-redacted/
05-traces/
06-test-output.txt
07-report.md
```

截图文件名包含任务、步骤和状态；所有 artifact 在交付前做 secret 扫描。

## D. 阶段 0：事实冻结和测试入口

### WDT-001：Windows/构建事实盘点

目标：从现有 manifest、package、脚本和文档整理实际 Electron、Next、Node、Python、vn.py、协议、安装器、VC++ 和 gateway 版本。

依赖：无。允许修改：本目录报告、必要的 `docs/windows-desktop-packaging/05-RESEARCH.md` 引用。验收：没有 `latest`；候选、已构建、已在 Windows 验证三种状态分开；未知项列为 BLOCKED。

### WDT-002：现有命令可运行性基线

目标：真实运行 `pnpm test`、`pnpm test:python`、`pnpm typecheck`、`pnpm build`、已有 Playwright 命令，记录每个实际结果。

依赖：WDT-001。允许修改：测试报告，不改生产代码。验收：报告包含版本、耗时、失败输出路径；不把历史报告复制成当前结果。

### WDT-003：Desktop harness 启动/关闭 smoke

目标：验证 Electron main、Next server、preload 和 PythonSupervisor 的启动/关闭入口；不测试交易行为。

依赖：WDT-002。允许修改：`tests/desktop/**`、桌面测试配置。验收：一次启动只有一个窗口和一个 engine；重复关闭幂等；readiness 失败不能显示 ready；失败生成截图和日志。

### WDT-004：测试 run 目录和敏感信息扫描

目标：建立跨测试复用的 artifact 命名、环境记录和 secret 扫描 helper。

依赖：WDT-003。允许修改：`tests/fixtures/**`、`tests/desktop/**`。验收：固定 seed/clock；扫描 DOM、日志、JSONL、导出和截图元数据；假 secret 命中即 FAIL。

## E. 阶段 1：Windows 安装器和首次启动

### WDT-005：安装包签名、hash 和架构检查

目标：在 Windows x64 验证 `.exe` 签名状态、SHA-256、版本、架构和内部/发布构建标识。

依赖：WDT-001。允许修改：`tests/desktop/installer/**`、发布报告。验收：hash 不匹配阻止测试；unsigned 构建明确标记为内部构建；不泄露签名私钥。

### WDT-006：clean VM 安装路径和普通权限

目标：模拟普通用户双击安装，覆盖默认路径、含空格路径、非 ASCII 路径、取消和无权限路径。

依赖：WDT-005。允许修改：installer smoke 测试和报告。验收：安装进度、错误和取消可见；安装目录资源可读但不写 mutable 数据；无开发工具也能完成安装。

### WDT-007：首次启动 health 链路

目标：验证 Electron -> Next health -> PythonSupervisor -> engine `hello/health` 的真实顺序和 UI 诊断。

依赖：WDT-003、WDT-006。允许修改：`tests/desktop/installer/**`、运行时测试。验收：每一步有事件/截图；缺组件显示稳定 code；不出现假 ready、白屏或重复 engine。

### WDT-008：用户数据目录和安装目录只读

目标：验证配置、数据库、日志、策略和缓存写入 `%LOCALAPPDATA%/QuantDesktop`，安装目录不产生可变文件。

依赖：WDT-006、WDT-007。允许修改：路径测试、报告。验收：重启保留允许的数据；secret 不在安装目录；路径含空格/非 ASCII 仍可读写。

### WDT-009：卸载和数据保留

目标：验证卸载、保留用户数据、再次安装读取数据和明确删除选项。

依赖：WDT-008。允许修改：installer 测试和文档。验收：默认不误删用户交易历史/secret；卸载结果可解释；残留只限文档规定的用户数据。

### WDT-010：升级、回滚和 hash 失败

目标：从上一版本升级到当前版本，注入错误包、协议不兼容和迁移失败。

依赖：WDT-009、WDT-005。允许修改：installer/upgrade 测试、CI smoke。验收：错误包不覆盖可运行版本；数据迁移可回滚或进入只读恢复；前后版本和 hash 可追踪。

## F. 阶段 2：vn.py engine 和 Demo 核心链路

### WDT-011：engine hello/health 契约

目标：断言 protocol、runtime、engine、vn.py、paper app、fixture gateway、profile 和 capabilities 字段。

依赖：WDT-007。允许修改：engine contract 测试和 schema。验收：第一条消息为 hello；未知命令/字段、版本不兼容和缺组件均有稳定错误；响应无 secret/绝对用户名路径。

### WDT-012：PAPER_LOCAL 离线证明

目标：在断网 clean VM 启动 `DEMO_VNPY/PAPER_LOCAL`，验证不调用 Live secret、不创建外连请求。

依赖：WDT-011。允许修改：Windows 网络捕获测试、Python 测试、报告。验收：网络监控无外连；启动、行情和下单仍可运行；不得降级到 TypeScript 撮合。

### WDT-013：LocalFixtureGateway 只发布行情

目标：验证 fixture gateway 的 Contract/Tick/Bar/时间事件和 source/timezone/stale 字段。

依赖：WDT-012。允许修改：`runtime/python/tests/**`、fixture 测试。验收：gateway 不发布 Order/Trade；同 seed 事件顺序和数量一致；脏 tick/bar 被拒绝或显式告警。

### WDT-014：Paper engine 订单生命周期

目标：用 UI 操作一笔订单，验证 vn.py engine 产生 accepted、partial、filled、cancelled、rejected 事件。

依赖：WDT-013。允许修改：`tests/e2e/**`、`tests/desktop/**`。验收：每个状态有截图和 event id；订单/成交/持仓关联正确；拒单不显示成功。

### WDT-015：订单幂等和刷新恢复

目标：重复点击、重复 IPC request、提交中刷新、关闭重启均不能产生第二笔订单。

依赖：WDT-014。允许修改：测试和必要的 bridge selector。验收：相同 `client_request_id` 返回同一 Order；恢复先同步订单/账户再恢复行情；无幽灵订单。

### WDT-016：账户、持仓和风险快照

目标：验证 equity、available、margin、币种、today/yesterday、long/short 和 snapshot stale。

依赖：WDT-014。允许修改：E2E、fixture、报告。验收：旧账户数据显示 stale；不把缺失字段显示为 0；风险阻断有可读原因和日志。

### WDT-017：策略生命周期和归因

目标：启动、暂停、恢复、停止和错误策略，检查心跳、strategy_id/run_id、订单归因和停止规则。

依赖：WDT-014、WDT-016。允许修改：策略 E2E、engine contract tests。验收：运行中不能无确认改参数；手工单是 `UNASSIGNED`；停止后行为符合策略规则。

### WDT-018：PnL 权威投影和日志

目标：验证 engine PnL 的 realized/unrealized/total/drawdown、费用、乘数、币种、stale 和日志跳转。

依赖：WDT-016、WDT-017。允许修改：PnL/log E2E、fixture。验收：TypeScript 不替换 engine 口径；订单、成交、策略和日志可互相跳转；导出脱敏。

### WDT-019：Demo reset 隔离

目标：生成 Demo 订单/持仓/PnL/日志后 reset，确认只清理 Demo store。

依赖：WDT-018。允许修改：reset E2E、数据隔离测试。验收：reset 前有明确确认和统计；Live mock 配置、secret reference 和数据不变；reset 后空状态可理解。

## G. 阶段 3：回测、Live mock 和连接能力

### WDT-020：BACKTEST_VNPY 安全边界

目标：使用固定 dataset 和策略 artifact 运行回测，确认不连接账户、不发订单、不读取 Live secret。

依赖：WDT-011、WDT-017。允许修改：回测 E2E、Python contract tests。验收：结果来自 vn.py CTA backtesting engine；dataset、费用、滑点和 hash 可追溯。

### WDT-021：Live mock manifest 和 secret reference

目标：动态渲染 Live mock gateway 表单，验证 password 遮罩、必填、未知字段和 secret reference。

依赖：WDT-011、WDT-019。允许修改：连接 E2E、fixture、secret scanner。验收：原文不进 DOM/URL/localStorage/log/screenshot/export；表单不是 gateway 硬编码分支。

### WDT-022：Live probe、二次确认和失败

目标：测试四通道成功、部分失败、认证失败和启用前二次确认。

依赖：WDT-021。允许修改：Live mock E2E。验收：probe 不启用、不下单；确认包含 mode/gateway/脱敏账户/capability；取消和错误不会 active。

### WDT-023：Live 断线和恢复安全

目标：Live mock 连接中断、交易超时、engine 重启和应用刷新后验证恢复。

依赖：WDT-022。允许修改：故障注入 E2E、engine tests。验收：断线禁止新单；恢复交易必须人工确认；不自动重放危险命令；事件最终状态唯一。

### WDT-024：gateway capability negative matrix

目标：逐项验证 `demo/ctp/xtp/tts/mini/sopt/femas/esunny/tora/ib/rqdata/xt/rpc` 的 manifest、字段、能力和未验证状态。

依赖：WDT-021。允许修改：`tests/unit/gateway-matrix.test.ts` 或等价测试、报告。验收：`rqdata`/`xt` 不能下单/查账户；RPC 不是普通交易柜台；未安装/未验证不会显示可用。

## H. 阶段 4：视觉、可用性和故障

### WDT-025：Windows 桌面全页截图基线

目标：固定 1440x900、1280x800 截取总览、行情、交易、策略、账户、连接、PnL、日志和诊断页。

依赖：WDT-014、WDT-018。允许修改：`tests/visual/**`、截图输出。验收：截图前等待业务状态；无遮挡、溢出、布局跳动；动态内容只 mask 非布局字段。

### WDT-026：窄屏、高 DPI 和弹窗截图

目标：覆盖 1024x768、768x1024、Windows DPI 125/150%、Live 确认、连接表单、错误和恢复弹窗。

依赖：WDT-025。允许修改：视觉测试和报告。验收：文字和按钮不重叠；危险状态不只靠颜色；关键错误文本不可被 mask。

### WDT-027：engine 启动失败和崩溃

目标：注入 hello 超时、缺 runtime、engine 非零退出、连续崩溃。

依赖：WDT-011、WDT-023。允许修改：desktop/engine tests。验收：显示 FAILED 和修复建议；保留脱敏诊断；不显示假 ready；Live 不自动重启下单。

### WDT-028：连接/行情/账户/数据库故障

目标：注入网络断开、stale、429/500/503、数据库只读、磁盘空间不足和慢响应。

依赖：WDT-016、WDT-023。允许修改：故障注入测试。验收：用户知道当前数据新鲜度和下一步；不丢历史；不重复订单；错误码稳定。

### WDT-029：键盘、焦点和可访问性 smoke

目标：仅用键盘完成模式选择、连接测试、下单前确认、撤单和导出；检查 role/label/aria。

依赖：WDT-025、WDT-026。允许修改：E2E/visual 测试和必要 selector。验收：焦点顺序合理；图标按钮有名称；弹窗焦点不会逃逸；错误与输入关联。

## I. 阶段 5：安全、性能和报告

### WDT-030：全链路 secret 扫描

目标：对 DOM、进程命令行、IPC、stdout/stderr、日志、trace、截图 OCR、localStorage、导出和 crash artifact 扫描假 secret。

依赖：WDT-021、WDT-022、WDT-027。允许修改：安全测试 helper、报告。验收：零明文命中；发现命中立即 BLOCKED，不删除证据后继续。

### WDT-031：进程、端口和资源泄漏

目标：启动、刷新、关闭、重启、崩溃恢复 20 次，检查 Electron/Next/engine 数量、loopback 端口和临时文件。

依赖：WDT-007、WDT-027。允许修改：desktop smoke tests。验收：无重复 engine、僵尸进程、固定端口依赖或安装目录污染。

### WDT-032：重复运行和 flake 审计

目标：连续运行核心旅程至少两次，比较事件、截图布局和结果；收集失败 trace。

依赖：WDT-014、WDT-025。允许修改：测试配置和报告。验收：seed/clock 固定；不靠 retry 掩盖 flake；差异有分类和处置。

### WDT-033：完整命令门禁

目标：运行 unit、integration、Python、E2E、visual、typecheck、build、installer smoke 并汇总真实结果。

依赖：WDT-002、WDT-032。允许修改：最终报告。验收：每条命令有版本、退出码、耗时、artifact；未运行项目明确标记。

## J. 阶段 6：缺陷修复任务模板

以下任务每发现一个实际缺陷复制一次，`N` 为缺陷编号。没有缺陷时不要虚构任务。

### WDT-034-N：缺陷最小复现

目标：把 `DEF-*` 复现缩到一个稳定步骤，保留原始截图、engine event 和脱敏日志。

依赖：对应发现任务。允许修改：缺陷测试和 `docs/.../06-defects/` 报告。验收：在同环境稳定复现或明确 BLOCKED；根因未猜测。

### WDT-035-N：缺陷根因修复

目标：只修复 `DEF-*` 根因。

依赖：WDT-034-N，且用户明确授权代码修复。允许修改：根因所属最小文件范围。验收：不降低现有断言、不添加 skip、不改变无关行为；代码 diff 与缺陷直接相关。

### WDT-036-N：缺陷针对性回归

目标：运行原始失败用例、相邻状态和一个反例，比较修复前后截图/事件。

依赖：WDT-035-N。允许修改：回归测试、缺陷报告。验收：原问题消失；没有新副作用；secret 扫描和事件顺序仍通过。

### WDT-037-N：缺陷影响面回归

目标：运行受影响的用户旅程、对应视觉状态和 gateway/engine contract。

依赖：WDT-036-N。允许修改：报告。验收：影响面判断有证据；必要时升级严重级别或追加任务。

### WDT-038-N：完整门禁回归

目标：修复后重跑 WDT-033，更新最终报告，不更新无关快照。

依赖：WDT-037-N。允许修改：最终报告。验收：所有真实命令有结果；遗留 P0/P1 为零，P2/P3 有接受人和后续任务。

### WDT-039：发布前人工签字包

目标：把安装包 hash、VM 信息、截图索引、engine 事件摘要、命令结果、缺陷状态和风险接受整理成单页签字包。

依赖：WDT-033、WDT-038-N（若有缺陷）。允许修改：本目录最终报告。验收：任何读者可从报告定位原始证据；没有“看起来通过”或未执行的结论。

### WDT-040：下一轮交接

目标：记录未验证 gateway、环境限制、已知 flake、未决产品决定和下一任务。

依赖：WDT-039。允许修改：`docs/NEXT_SESSION.md`（如用户授权）和本目录 README/报告。验收：下一模型只需阅读交接即可继续；不重复已完成测试，不遗失失败证据。

## K. 低级模型固定交付格式

```text
## Understanding
<当前 WDT 的目标、明确不包含的内容、依赖>

## Files Changed
- <path>: <reason>

## Environment and Isolation
- Windows/VM:
- seed/clock:
- mode/gateway:
- fake services:
- secret handling:

## User Actions
1. <真实用户动作> -> <页面可见结果> -> <screenshot id>

## Engine Evidence
- hello/health:
- relevant events:
- order/account/pnl side effects:

## Tests
- `<command>`: PASS | FAIL | BLOCKED | NOT RUN
- artifacts: <paths>

## Defects
- <DEF id / none>: <repro, severity, status>

## Review
- scope:
- data/mode isolation:
- secret safety:
- visual/accessibility:
- flake risk:

## Handoff
- next WDT:
- known blockers:
```

不得输出未运行测试的通过结论，不得把“已实现”写成“已在 Windows clean VM 验证”。
