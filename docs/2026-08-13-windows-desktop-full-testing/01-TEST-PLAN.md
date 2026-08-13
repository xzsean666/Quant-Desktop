# Quant Desktop Windows 安装后全流程测试方案

版本：1.0  
日期：2026-08-13  
状态：待执行；不代表本轮已经通过  
适用范围：Windows x64 安装包、Electron 桌面壳、Next UI、本地 Python/vn.py engine、Demo/回测/Live mock、连接配置、交易工作区、策略、PnL、日志和安装生命周期

## 1. 目标与验收口径

本方案回答一个具体问题：一个普通 Windows 用户在没有 Python、Node.js、pnpm、Git、Visual Studio 和仓库源码的机器上安装 Quant Desktop 后，能否安全、可理解、可恢复地完成完整工作流。

必须覆盖：

1. 下载并校验安装包、安装到普通用户可写路径、首次启动、更新、卸载和数据保留。
2. 用户在桌面 UI 中选择 `DEMO_VNPY`，由内置 vn.py engine 启动 `MainEngine/EventEngine`、`vnpy_paperaccount` 和 `LocalFixtureGateway`。
3. 用户通过真实点击、输入、选择、确认、取消、刷新和重启完成行情、下单、成交、撤单、账户、持仓、策略、PnL、日志和导出流程。
4. 每一个关键用户动作都有截图；关键动作同时保存脱敏 engine JSONL 事件、应用日志和必要 trace。
5. 断网、引擎崩溃、连接降级、重复提交、刷新中断、数据库只读和安装失败均有可观察的恢复行为。
6. Demo、回测、Live mock 三种模式隔离；Demo 不读取 Live secret、不触网、不写 Live 数据；Live 未经确认不能连接或下单。
7. 发现缺陷后能形成 `DEFECT -> FIX -> TARGETED REGRESSION -> FULL REGRESSION` 闭环；修复不能由测试绕过或隐藏。

不接受以下替代：只运行 unit/integration、只打开开发服务器、只做 API 请求、只看一张首页截图、只验证安装器退出码、用 TypeScript 撮合器代替 vn.py engine、用历史报告代替本轮证据。

## 2. 产品和引擎边界

```text
Windows 用户
  -> NSIS installer
  -> Electron main/preload
  -> Next standalone UI
  -> PythonSupervisor
  -> versioned JSONL IPC
  -> vn.py MainEngine/EventEngine
       |-> DEMO_VNPY/PAPER_LOCAL: vnpy_paperaccount + LocalFixtureGateway
       |-> BACKTEST_VNPY: vn.py CTA backtesting engine + fixed dataset
       |-> LIVE_VNPY: user-approved mock gateway only in this test
```

- Renderer 只能通过 allowlist IPC/应用 use case 取得状态，不能读取 secret、启动任意进程或直接 import vn.py。
- `LocalFixtureGateway` 只发布 Contract/Tick/Bar/时间事件；订单撮合、Order/Trade/Position/PnL 事件必须来自 vn.py paper engine。
- `BACKTEST_VNPY` 不连接交易账户、不发真实订单；`LIVE_VNPY` 在本方案只允许本地 fake gateway 或隔离仿真端点。
- 交易网关、数据服务和 RPC 服务必须按 manifest/capability 区分；manifest 登记不等于已验证支持。
- License Server 只负责授权、软件版本和数据下载授权，不接收交易数据、secret、策略参数或 PnL。

## 3. 禁止事项和安全前提

- 禁止真实交易所、券商、CTP、TTS、XTP、IB 登录、真实下单、撤单、资金查询或真实行情下载。
- 只能使用显式标记的假账号、假 secret、固定 symbol、固定时间和固定 seed。测试 secret 例如 `TEST-ONLY-DO-NOT-USE-20260813`。
- secret、完整账户号、token、证书、机器指纹、presigned URL、完整 endpoint 不得进入截图、DOM、URL、localStorage、trace、崩溃报告、命令行、stdout/stderr、日志或 Git。
- Demo 运行时用 Windows 防火墙/网络监控证明没有外连；不要只根据配置字段推断“未联网”。
- 不使用当前市场时间、实时行情、开发者机器已有数据库或未固定版本的外部服务。
- 不用 `skip`、`only`、空断言、宽泛 `toBeTruthy`、盲目更新快照或修改业务逻辑来让测试通过。
- 任何缺陷修复必须保留原始失败证据、最小复现、修复 diff、针对性回归和完整回归结果。

## 4. 测试环境矩阵

### 4.1 必测环境

| 环境 | 配置 | 目的 | 必须留证 |
| --- | --- | --- | --- |
| VM-W11-CLEAN | Windows 11 x64，普通用户，无开发工具，安装前断网 | 真实安装后 Demo 用户体验 | 系统版本、架构、安装包 hash、安装截图、启动截图 |
| VM-W11-NET | Windows 11 x64，普通用户，允许访问本地 stub | Live mock、更新和错误提示 | stub 地址、网络摘要、脱敏日志、截图 |
| VM-W11-UPGRADE | 已安装上一版本后安装新版本 | 升级、迁移、回滚和数据保留 | 两版 hash、用户数据 hash/统计、前后截图 |
| DEV-CI | 仓库锁定 Node/pnpm，浏览器和 Python 测试依赖固定 | unit/integration/E2E/visual | 命令、版本、报告、trace |

### 4.2 版本和固定输入

实施前从实际构建 manifest 填入确切版本，禁止 `latest`：

```text
OS: Windows 11 x64 <build>
Installer: <filename> / SHA-256 <hash>
App: <version> / commit <sha>
Electron: <version>
Next/Node: <version>
Python embedded runtime: <version>
vn.py / vnpy_paperaccount / strategy app: <version>
Engine protocol: <version>
VC++ runtime policy: <version or self-contained>
TEST_SEED=20260813
TEST_NOW=2026-08-13T01:30:00.000Z
TEST_TIMEZONE=Asia/Shanghai
```

### 4.3 固定数据

使用明显的测试标识，不使用真实客户信息：

| Fixture | 内容 | 用途 |
| --- | --- | --- |
| F-001 | Demo account：equity 1,000,000 CNY，available 800,000 | 账户和风控 |
| F-002 | `IF2406.CFFEX`、`RB2410.SHFE`、`600000.SSE`、`510300.SSE` 合约元数据 | symbol、tick、multiplier、交易所 |
| F-003 | 20 tick、10 根 1m bar、实时 bar 更新、stale 和缺口 | 行情和 K 线 |
| F-004 | accepted、partial、filled、cancelled、rejected 各一单 | 订单生命周期 |
| F-005 | long/short、today/yesterday、不同 multiplier/fee 的持仓 | 账户、持仓、PnL |
| F-006 | running、paused、stopped、error、heartbeat timeout 策略 | 策略生命周期 |
| F-007 | 连接、订阅、下单、成交、拒单、撤单、stale、风控、PnL、导出事件 | 日志和审计 |

故意异常数据：bar 高低价矛盾、负 volume、乱序/重复时间、tick bid>ask、未来时间、重复 event id、filled quantity 超量、未知 order 状态、账户 available>equity、旧 snapshot、重复成交、5xx/429/timeout/断线。每种异常必须同时断言 UI 文本、引擎状态、日志事件和无副作用。

## 5. 证据和截图规范

### 5.1 动作编号

每个测试用例使用 `RUN-<case>-<step>` 编号。例如 `RUN-E2E-05-07` 表示订单流程第 7 步。截图文件名必须包含编号和状态：

```text
RUN-E2E-05-01-after-install.png
RUN-E2E-05-02-demo-banner.png
RUN-E2E-05-07-order-partial-fill.png
RUN-E2E-05-14-export-redacted.png
```

### 5.2 必拍时刻

至少拍摄：安装欢迎页、安装路径、安装完成、首次启动、引擎 health、模式选择、连接表单、四通道 probe、行情加载、下单前、订单 accepted/partial/filled/rejected、撤单确认、账户持仓、策略启动/停止、PnL、日志筛选、导出结果、断线、恢复、Demo reset、升级、卸载完成。失败时额外拍错误前后两张。

### 5.3 截图规则

- 全屏截图优先，保留 Windows 标题栏/任务栏上下文；关键弹窗另拍局部截图。
- 固定 1440x900、1280x800；另测 1024x768 和 768x1024。移动端仅用于响应式 Web 视图，不代替 Windows 桌面验收。
- 禁止用黑框、裁剪或 mask 遮挡错误文本、状态徽章、订单数据、表格列或敏感泄露；只可 mask 固定随机 ID/毫秒时间等非布局字段。
- 截图前等待明确业务状态（DOM 状态、engine event 或 readiness），禁止固定 sleep 代替等待。
- 截图后自动扫描 OCR/文本、文件名和图片元数据中的 secret；失败证据也必须脱敏。

### 5.4 非截图证据

每个完整链路保存：安装包 SHA-256、环境信息、引擎 JSONL 事件、Electron/engine 脱敏日志、网络请求摘要、Playwright trace（失败保留，成功按策略保留）、导出文件 hash、缺陷报告。所有证据写入独立 run 目录。

## 6. Windows 用户旅程测试

### U-01 安装和首次启动

1. 在 clean VM 记录系统版本、架构、用户权限、已安装运行库、网络状态并拍 `U-01-01-environment.png`。
2. 校验安装包签名和 SHA-256；拍文件属性和校验结果。
3. 双击 `.exe`，验证 UAC、安装语言、许可/隐私说明、目标路径、磁盘空间检查和取消行为；每个页面拍照。
4. 分别安装到普通 ASCII 路径、含空格路径、含非 ASCII 路径；不能默认写入安装目录之外的未知目录。
5. 安装完成启动应用；首次启动等待 Electron、Next health、PythonSupervisor、engine hello/health 全部出现，拍启动完成和诊断页。
6. 关闭应用并重新启动；验证没有白屏、僵尸 engine、端口冲突或重复进程。

通过条件：普通用户无需全局 Python/Node/pnpm/Git；安装目录资源只读；可变数据写入 `%LOCALAPPDATA%/QuantDesktop`；启动失败给出可操作原因和诊断导出。

### U-02 Demo 模式与核心引擎互动

1. 选择 `DEMO_VNPY`，确认顶部、连接卡片、订单详情和导出均显示 `DEMO_VNPY/PAPER_LOCAL`。
2. 观察 engine hello：protocol、runtime、vn.py、paper app、fixture gateway 和 capabilities；截图并保存 JSONL。
3. 在连接页点击测试四通道，确认 transport/market_data/trading/account 各自状态和延迟；测试不产生订单。
4. 订阅 F-002 标的，确认 Contract/Tick/Bar 事件进入 UI，source/as_of/timezone/stale 可见；拍行情、K 线和盘口。
5. 提交一笔限价单，逐步等待 vn.py 产生 accepted -> partial -> filled，分别拍照并把 order/trade event 与页面订单 ID 对齐。
6. 提交一笔不会成交的订单，点击撤单并确认 cancelled；再提交拒单 fixture，确认页面显示稳定错误原因。
7. 刷新页面、关闭再启动应用；先同步 engine 的 order/account，再恢复行情，验证不重复下单、不重复成交、不生成幽灵记录。
8. 启动 F-006 策略，观察 strategy run、heartbeat、strategy_id/run_id 归因订单；停止后确认未完成订单按策略策略规则处理。
9. 检查账户、持仓、PnL、费用、乘数、币种、日志和导出；手工订单必须归入 `UNASSIGNED`。
10. 执行 Demo reset；确认只清理 Demo 交易数据，显示清理统计并拍确认前后截图。

通过条件：订单、成交、持仓和 PnL 事件来源为 vn.py engine；TypeScript 只作投影；断网仍可运行；Live secret vault 未被调用。

### U-03 回测模式

1. 切换到 `BACKTEST_VNPY` 前停止策略并确认；拍切换弹窗。
2. 选择固定 dataset、策略 artifact、合约 metadata、手续费、滑点和时间范围；验证参数摘要和 hash。
3. 运行回测，保存 engine progress/complete/error 事件和结果截图。
4. 检查成交、权益曲线、回撤、费用和策略归因；与固定期望值比对。
5. 回测期间尝试连接、下单或读取 Live secret；操作必须禁用或返回清晰原因。

### U-04 Live mock 安全流程

1. 使用固定假 gateway 和假 secret reference；确认表单只显示遮罩和末四位。
2. 测试连接失败、部分通道失败、成功 probe；测试阶段不能 active、不能下单。
3. 启用 Live 前必须显示模式、gateway、脱敏账户、能力和风险说明，并要求明确二次确认。
4. 取消确认、输入错误确认、刷新和重启均不得自动连接或恢复交易。
5. 连接成功后用 mock order 验证幂等、撤单和断线禁止新单；所有日志/截图/导出做 secret 扫描。

## 7. 业务场景与断言矩阵

| Case | 用户动作 | UI 断言 | 引擎/数据断言 | 截图 |
| --- | --- | --- | --- | --- |
| E2E-01 | 启动、刷新、切换模式 | 模式徽章正确；运行中禁止热切换 | profile 不加载错误组件 | 启动、切换、确认 |
| E2E-02 | Demo onboarding | 动态 manifest、必填和未知字段错误可见 | 四通道 probe 不产生副作用 | 表单、probe |
| E2E-03 | 行情订阅/取消 | source、时区、延迟、stale 可见 | Contract/Tick/Bar 顺序和去重正确 | 行情、断线 |
| E2E-04 | 下单全生命周期 | 数量、价格、状态时间线、错误原因正确 | client_request_id 幂等，Order/Trade 关联 | 前/中/后状态 |
| E2E-05 | 账户/持仓 | equity、available、margin、today/yesterday 正确 | stale snapshot 不被当作新资金 | 账户、风险 |
| E2E-06 | 策略 | 启动/暂停/恢复/停止/错误和心跳可见 | strategy_id/run_id 归因；停止规则生效 | 各状态 |
| E2E-07 | PnL/日志/导出 | 筛选、图表、跳转、导出可用 | engine PnL 权威，事件可审计，导出脱敏 | PnL、日志、文件 |
| E2E-08 | 刷新/重启/断线 | 恢复步骤明确，不能假装 connected | 先同步订单账户再行情；不重复下单 | 故障、恢复 |
| E2E-09 | Demo reset | 确认、统计、空状态明确 | Demo 清理不影响 Live | 前后对比 |
| E2E-10 | 安装/升级/卸载 | 进度、错误、回滚、保留说明清楚 | runtime hash、schema migration 和数据规则正确 | installer 各页 |

## 8. 交易引擎核心互动检查表

### 8.1 启动和协议

- [ ] Electron 只从应用 resources 下启动唯一 engine 进程。
- [ ] 第一条 engine 消息为 `hello`，包含 protocol/runtime/engine/profile/capabilities，不包含 secret 或绝对用户路径。
- [ ] `health` 未连接账户也能报告组件状态；缺组件时返回稳定 code 和修复建议。
- [ ] JSONL request/event id 单调可追踪；未知命令/字段被拒绝；超时不会自动重试危险命令。

### 8.2 vn.py 事件语义

- [ ] `LocalFixtureGateway` 发布 Contract/Tick/Bar，不产生 Order/Trade。
- [ ] Paper engine 生成 order/trade/position/account/PnL 事件；TypeScript 不计算权威成交或 PnL。
- [ ] 重复/乱序 event id 去重或显式告警；filled quantity、状态转换和数量单位均有约束。
- [ ] engine 重启后先恢复可审计状态，再允许用户选择恢复行情；Live 永不自动恢复下单。

### 8.3 资源和退出

- [ ] 关闭顺序为停止策略 -> 断开 gateway -> flush 事件 -> 关闭 engine -> 关闭 Next -> 退出 Electron。
- [ ] 重复关闭幂等；engine 崩溃可见；连续崩溃进入 FAILED，不静默重启 Live。
- [ ] stdout/stderr、命令行、诊断导出和 crash report 全部通过字段白名单/脱敏器。

## 9. 视觉回归与人工可用性

每个页面至少覆盖 `loading`、`empty`、`success`、`degraded`、`stale`、`error`、`confirmation`、`permission denied`。页面：总览、行情、交易、策略、账户、连接、PnL、日志、运行时诊断、错误恢复。

检查项目：

- 导航、模式徽章、连接状态、表格、图表和弹窗无重叠；长错误和长 symbol 不溢出。
- 窄屏允许横向滚动，但不能把数量、价格、状态和危险操作压到不可读。
- Demo/Live、成功/警告/错误不只依靠颜色，有文字、图标或数值语义。
- loading 不改变稳定布局；按钮、输入和弹窗键盘可达；图标按钮有 aria-label/tooltip。
- Windows 缩放 100%、125%、150% 各取至少一组截图；高 DPI 下字体、弹窗和表格仍可读。

## 10. 故障注入矩阵

| 故障 | 注入位置 | 预期用户体验 | 不能发生 |
| --- | --- | --- | --- |
| engine hello 超时 | PythonSupervisor | 显示启动失败、诊断路径、重试/退出 | 假装 Demo ready |
| engine 进程崩溃 | engine sidecar | 显示 FAILED、保留订单最终状态 | 自动恢复 Live 下单 |
| fixture gateway 断开 | market channel | 行情 stale/断开，恢复需明确状态 | 生成未来 tick |
| trading channel timeout | engine mock | 下单进入 pending/unknown 并给恢复步骤 | 重试造成重复订单 |
| account 503 | account adapter | 保留旧值但标 stale | 把旧 available 当安全资金 |
| 数据库只读 | userData | 进入只读恢复页，可导出诊断 | 静默丢交易历史 |
| 安装路径无权限 | installer | 提示选择路径或提升权限 | 写入系统敏感目录 |
| 更新包 hash 错误 | updater/installer | 阻止安装并保留旧版本 | 覆盖可运行版本 |
| Live secret vault 失败 | secret port | 不连接，显示可操作错误 | 把 secret 写到日志/配置 |

## 11. 通过门槛

发布或交付前必须满足：

1. W-01 至 W-10 Windows 用户旅程在 clean VM 实际执行并有完整截图。
2. E2E-01 至 E2E-10 的关键路径至少连续运行两次；失败必须有 trace 和分类，不得靠重跑隐藏 flake。
3. engine hello/health、Demo PaperLocal、回测、Live mock 的协议和事件断言全部通过。
4. 订单 accepted/partial/filled/cancelled/rejected、重复请求、刷新/重启、断线和 reset 均无重复副作用。
5. 所有 manifest gateway 至少有 schema/capability negative test；数据服务不能出现在可下单列表。
6. 视觉截图在视口、DPI、主题和关键状态全部人工审核；差异标记为回归、预期、flaky 或错误基线。
7. secret 扫描、依赖检查、类型检查、构建、unit/integration、Python、Playwright、Windows installer smoke 均记录真实命令结果。
8. 未解决 P0/P1 缺陷为零；P2/P3 必须有风险接受人、复现步骤和后续任务。

## 12. 缺陷修复闭环

发现问题时建立 `DEF-YYYYMMDD-NNN`，记录：环境、commit、任务、复现步骤、预期/实际、严重级别、截图、engine event、脱敏日志、是否有副作用。

修复流程：

1. 先保留失败测试或最小人工复现，不先改基线。
2. 明确根因属于 installer、Electron、UI、bridge、vn.py engine、fixture、数据投影或测试环境。
3. 只修改根因所属范围，补充回归断言；禁止降低断言、mask 关键区域或添加 skip。
4. 先运行针对性回归，再重跑受影响旅程，最后重跑完整门禁。
5. 新截图与旧截图并排审核；修复后的报告链接回 `DEF-*`，并记录未解决风险。

## 13. 执行报告模板

```text
Run: <run-id>
Date: <local time / UTC>
VM: <Windows version, x64, user/admin, DPI, network>
Installer: <file, SHA-256, signature>
Commit/App/Engine/Protocol: <values>
Seed/Clock: <values>
Result: PASS | FAIL | BLOCKED

Cases: <W/E case counts>
Screenshots: <directory and count>
Engine events: <JSONL path and event summary>
Logs/traces: <redacted paths>
Commands actually run: <command -> result>
Defects: <DEF ids, severity, status>
Security scan: <result; no secret evidence>
Known limitations: <manual-only or unverified gateway items>
Next action: <next task or release decision>
```
