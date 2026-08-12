# Quant Desktop E2E、视觉与交易所对接测试规范

版本：1.0  
日期：2026-08-12  
适用范围：Quant Desktop 本地客户端及其本地测试适配器

## 1. 目标与不可测试假设

本规范用于发现以下问题：

1. 页面能否从启动、选择模式、连接、行情、下单、成交、持仓、策略、PnL、日志到导出完整走通。
2. Demo 与 Live 是否真正隔离；刷新、重启、断线、重试不会重复下单或污染另一种模式。
3. 不同 gateway 的字段、能力、时区、合约映射和失败语义是否被统一契约正确表达。
4. 空数据、脏数据、延迟数据、部分成交、拒单、撤单和异常恢复是否可见且不会误导用户。
5. 桌面宽屏、窄屏和关键 loading/error/empty/danger 状态是否没有遮挡、跳动、溢出或颜色语义错误。
6. secret、账户号、原始 gateway 响应、URL 和诊断导出是否始终脱敏。

当前仓库已有 Vitest 单元/集成测试和 `tests/integration/desktop-e2e.test.ts` 的非浏览器交易回归。后续测试不能把该测试误称为浏览器 E2E；必须补充真正的浏览器驱动测试或在缺少浏览器 harness 时先完成环境任务。

以下事项不允许在自动化测试中执行：

- 真实交易所、券商、CTP/TTS/XTP/IB 账号的登录、真实下单、撤单或资金查询。
- 把真实 API key、密码、证书、账户号写入 fixture、快照、URL、日志、截图或 CI artifact。
- 依赖当前市场时间、实时行情、真实网络或未固定版本的外部服务。
- 通过修改生产代码来“让测试通过”；发现产品缺陷应保留失败证据并报告。

## 2. 当前系统基线

测试设计必须以当前文档和代码为准：

- UI 页面：总览、行情、交易、策略、账户、连接、日志、PnL。
- 模式：`DEMO`、`LIVE`；MVP 只允许一个 active connection。
- 连接子通道：`transport`、`market_data`、`trading`、`account`。
- 统一对象：Instrument、Tick、Bar、Order、Trade、Position、AccountSnapshot、StrategyRun、PnlPoint、ActionEvent。
- 已有 manifest：`demo`、`ctp`、`xtp`、`tts`、`mini`、`sopt`、`femas`、`esunny`、`tora`、`ib`、`rqdata`、`xt`、`rpc`。
- `rqdata` 和 `xt` 是数据服务，`rpc` 是跨进程服务；它们不能被 UI 当成普通可下单交易账户。
- Demo 应无网络、无 secret、无 vn.py 安装也能启动；Live 连接启动策略和危险操作必须确认。

实施前必须重新阅读：`Agent.md`、`docs/desktop-upgrade/README.md`、`01-UPGRADE-SPEC.md`、`02-UI-SPEC.md`、`03-INTEGRATION-MATRIX.md`、`04-DATA-PNL-LOGS.md`、`05-TASKS.md`、当前页面和相关 package。

## 3. 测试分层与证据

### 3.1 层次

| 层次 | 目的 | 推荐工具/位置 | 通过条件 |
| --- | --- | --- | --- |
| 契约/单元 | schema、状态机、金额/时间、脱敏、幂等 | Vitest，`tests/unit` | 边界和未知字段都有断言 |
| 集成 | store、adapter、事件顺序、故障注入 | Vitest，`tests/integration` | 不访问真实外部交易所 |
| 浏览器 E2E | 从 UI 到本地应用服务的用户链路 | Playwright 或项目批准的浏览器 harness，`tests/e2e` | 真实点击/输入/刷新后状态仍正确 |
| 视觉回归 | 布局、遮挡、溢出、主题和状态 | 浏览器截图 diff | 基线由人工批准，差异有分类说明 |
| 手工 smoke | 实际安装包和开发服务器启动 | 发布前 runbook | 只验证无法稳定自动化的环境差异 |

### 3.2 每个测试必须保留

- 测试 ID、环境、模式、gateway、fixture seed、固定时钟。
- 失败时的 URL/页面、控制台错误、网络请求摘要、截图和 trace；摘要必须脱敏。
- 预期结果、实际结果、是否为产品缺陷、是否为测试环境故障。
- 不把“测试通过”写成未实际运行的命令结果。

## 4. 固定测试环境

默认环境应包含：

- Node.js 22 LTS、pnpm 10.x、仓库锁定版本。
- 本地 Next.js 开发/测试服务；若使用浏览器测试，服务启动和关闭由 harness 管理。
- 隔离的临时本地数据库或 in-memory store；每个 worker 不共享可变数据。
- Demo adapter、fake clock、fake random、可控 event queue、可注入的 gateway failure。
- 不启动真实交易所连接。需要网络错误时使用本地 stub 的 timeout、断开、半连接和错误响应。
- 测试数据每次运行前创建，结束后删除或使用临时目录；不得依赖开发者机器现有数据。

固定设置建议：

```text
TEST_MODE=DEMO
TEST_SEED=20260812
TEST_NOW=2026-08-12T09:30:00.000Z
TEST_TIMEZONE=Asia/Shanghai
```

这些名称是测试约定，不代表必须立即新增环境变量。实现时应优先复用项目已有 clock/config port。

## 5. 测试数据工厂与故意异常数据

所有数据都用明显的测试标识，例如 `E2E-20260812-*`，不得使用真实账户信息。

### 5.1 正常数据集

| ID | 数据 | 关键内容 |
| --- | --- | --- |
| D-001 | Demo account | balance 1,000,000 CNY，available 800,000，固定时间 |
| D-002 | Instruments | `IF2406.CFFEX`、`RB2410.SHFE`、`600000.SSE`、`510300.SSE`，包含 tick、multiplier、price_tick、时区 |
| D-003 | Market stream | 20 个 tick、10 根 1m bar，含一个实时更新和一个 final bar |
| D-004 | Orders | accepted、partial fill、filled、cancelled、rejected 各一单；每单唯一 client_request_id |
| D-005 | Position | long、short、today/yesterday position、不同 multiplier 和 fee |
| D-006 | Strategy | running、paused、stopped、error 各一个；一个 `UNASSIGNED` 手工订单 |
| D-007 | Logs | 连接、订阅、下单、成交、拒单、撤单、stale、风控阻断、PnL 重算、导出事件 |

### 5.2 故意异常数据

测试必须确认应用拒绝、标记或明确展示，而不是静默修正：

- Bar：`high < low`、close 超出 high/low、负 volume、时间倒序、重复时间、缺口、不同 timezone/source 混合。
- Tick：负价格、bid 大于 ask、未来时间、重复 event id、stale 超时。
- Order：filled_quantity 大于 quantity、未知状态、重复 client_request_id、网关 order id 重复、拒单无原因。
- Account：available 大于 equity、负 margin、旧快照超过 `stale_after`、不同币种混算。
- PnL：缺少 multiplier/fee、无归因成交、重复成交事件、浮点边界、平仓数量超过持仓。
- Connection：transport healthy 但 trading failed、部分通道超时、测试连接成功后启用失败、重启后错误地恢复 CONNECTED。
- UI/API：空列表、无权限、401/403、429、500/503、网络断开、慢响应、重复提交、页面刷新中断。

每个异常数据测试都要断言：用户看到什么、可否继续操作、日志是否产生、是否会产生订单/资金副作用。

## 6. 浏览器 E2E 场景清单

### E2E-001 启动与模式边界

验证无网络、无 secret 的 Demo 启动；顶部和页面均显示 `DEMO`；刷新后模式仍正确；从 Demo 切 Live 前必须停止策略、断开连接并显示确认；运行策略时禁止热切换。

### E2E-002 Demo 连接 onboarding

选择 Demo、填写动态 manifest 字段、未知字段/必填错误可见、保存草稿、测试四通道、启用连接、断开和删除草稿。测试连接不能写订单或改变 active connection。

### E2E-003 Live 安全 onboarding（全 mock）

使用占位凭据和本地 fake gateway；secret 输入遮罩，页面、网络摘要、localStorage、截图、日志和导出中没有原文。测试失败不会启用；启用确认展示模式、gateway、脱敏账号和能力；刷新后不自动恢复交易连接。

### E2E-004 行情与 K 线

选择标的和周期、加载历史、订阅 tick、取消订阅、实时 bar 更新、切换 source/adjustment/timezone。显示 source、as_of、市场时区、延迟和 stale；断线时不生成未来数据。

### E2E-005 订单全生命周期

Demo 下单、accepted、partial fill、filled、撤单、拒单、错误原因、订单详情时间线和成交关联。重复提交相同 client request 只能有一张订单；刷新和重新进入页面不重复下单。

### E2E-006 持仓、账户和风险

成交后账户/持仓更新，资金摘要、可用、保证金、today/yesterday position、数据时间和来源一致。账户查询失败保留旧快照但明确 stale，不将旧 available 当成可安全下单资金。

### E2E-007 策略生命周期

启动、暂停、恢复、停止、错误、心跳超时；Live 启动二次确认；停止后才允许修改参数；策略订单带 strategy_id/run_id，手工订单归入 `UNASSIGNED`。

### E2E-008 PnL 与日志

验证 realized/unrealized/total/drawdown、费用、乘数、币种、按策略/日期/模式筛选、gateway reported 差异和 stale 标记。日志可跳转订单/策略，CSV/JSON 导出按筛选范围且不含 secret。

### E2E-009 重启、断线与恢复

在连接中断、订单提交中、页面刷新、应用重启和数据库暂时不可用时验证：不重复下单；先同步订单/账户再恢复行情；恢复交易必须人工确认；本地诊断可导出。

### E2E-010 Demo reset 与 Live 隔离

生成 Demo 订单/成交/PnL/日志后执行 reset；只清理 Demo，Live 数据、secret 引用和审计不变；导出带 mode；reset 需要确认且可看到清理统计。

## 7. 视觉回归计划

### 7.1 视口、主题和状态

至少建立以下基线：

| 维度 | 值 |
| --- | --- |
| Desktop | 1440x900、1280x800 |
| Narrow | 1024x768、768x1024 |
| Mobile/折叠检查 | 390x844、412x915 |
| 主题 | dark、light（若当前实现已提供） |
| 状态 | loading、empty、success、degraded、error、stale、confirmation、权限拒绝 |

视觉测试只比较稳定 fixture 和固定时钟；隐藏动态时间、随机 ID、光标、动画或使用项目批准的 mask。mask 不能遮住布局问题、错误文本、状态徽章或数据表格。

### 7.2 页面基线

总览、行情、交易、策略、账户、连接、日志、PnL、Live 确认弹窗、错误/恢复页均至少一张整页截图；表格和图表另做局部截图，覆盖横向滚动、长错误、空状态和长名称。

### 7.3 视觉验收

- 不允许导航、标题、表格、按钮、图表或弹窗相互遮挡。
- 文字不能溢出父元素；窄屏可横向滚动但不能把列压到不可读。
- Live/Demo、成功/警告/错误不能只依赖颜色，必须有文字、图标或数值。
- loading 不应改变稳定 grid；截图前等待数据状态而不是固定 sleep。
- 每个差异分类为真实回归、预期变更、测试不稳定或基线错误；禁止盲目更新所有快照。

## 8. Gateway / 交易所对接测试矩阵

### 8.1 分类覆盖

| 类别 | gateway | 必须验证 | 允许的自动化方式 |
| --- | --- | --- | --- |
| Demo/仿真 | `demo`、`tts` | 无网络、撮合、订单状态、账户、reset；`tts` 额外确认 simulated | 本地 fake adapter；不连真实仿真柜台 |
| 国内期货 | `ctp`、`mini`、`femas`、`esunny` | manifest、字段/secret、四通道、symbol、下单/撤单能力声明、时区 | contract tests + 本地 mock |
| 期权/证券 | `xtp`、`sopt`、`tora` | 股票/ETF/期权字段、价格 tick、可用能力、合约映射 | contract tests + 本地 mock |
| 海外 | `ib` | host/port/client_id、America/New_York、市场类别、断线重连语义 | local TWS/IB mock 或 adapter fake；不连生产账号 |
| 数据服务 | `rqdata`、`xt` | `historicalBars=true`，order/account/positions=false，不能从交易页下单 | manifest/UI negative tests |
| 跨进程服务 | `rpc` | REQ/SUB 地址、四通道、超时/断线；是否允许下单由 capability 决定 | local RPC stub |

### 8.2 每个可声明支持的交易 gateway 都要过

1. manifest schema：字段类型、必填、未知字段拒绝、secret 脱敏、版本/文档链接。
2. lifecycle：草稿、测试、启用、断开、删除 secret、重启恢复 `DISCONNECTED`、单 active 约束。
3. capability：transport/market_data/trading/account 四通道分别可健康、降级、失败。
4. market：tick、历史 bar（若声明支持）、取消订阅、canonical/gateway symbol、市场时区和 stale。
5. trading：下单、状态回报、部分成交、撤单、拒单、重复 request 幂等；不支持时 UI 必须禁用并说明原因。
6. account：余额、持仓、委托、成交查询；缺字段显示 `N/A` 和原因，不能用 0 伪装。
7. safety：断线禁止新单，恢复交易需确认，日志/崩溃/导出无 secret。

“manifest 已登记”不能等同于“已支持”。真实 gateway 需要在隔离环境通过 capability probe 和人工账号演示后，才能标记为 verified；本测试套件只负责自动化契约和 mock lifecycle。

## 9. 故障注入与安全检查

至少注入：DNS/连接失败、连接超时、认证失败、行情单通道断开、账户查询超时、交易通道拒绝、事件重复/乱序、数据库只读、磁盘空间不足、服务 429/500/503、浏览器刷新中断。

每种故障都检查：

- 稳定错误码和用户可读信息；不暴露堆栈、密码、token、完整地址或 gateway 原始敏感字段。
- 订单是否保持单一最终状态；是否产生补偿/审计事件；是否错误重试下单。
- UI 是否显示连接/数据新鲜度/风险状态；恢复步骤是否明确。
- Demo 故障不会读 Live secret，不会触达真实网络；Live 故障不会清理 Demo 数据。

## 10. 通过门槛与报告

合并/发布前最低门槛：

1. 所有当前 unit/integration 测试通过，且没有用 skip、only、假断言掩盖失败。
2. E2E-001 至 E2E-010 在隔离环境通过；关键路径至少运行两次，证明没有随机 flake。
3. 视觉基线在指定视口/主题/状态通过；任何差异都有人工分类。
4. 至少覆盖所有 manifest gateway；数据服务和不可交易能力有 negative test。
5. 异常数据集全部有明确拒绝、告警或 stale 断言。
6. secret 扫描、依赖/类型检查、lint、构建和测试证据真实可复现。

报告模板：

```text
Run: <date/time>
Commit: <sha>
Environment: <node/pnpm/browser/database>
Seed/Clock: <seed>/<UTC now>
Suites: unit / integration / e2e / visual / gateway-contract
Result: pass | fail | blocked
Failures: <test id, expected, actual, artifact path>
Security check: <secret scan summary>
Known limitations: <real gateway/manual-only items>
```

