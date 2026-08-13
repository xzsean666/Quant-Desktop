# Desktop 升级任务拆分

> **执行顺序覆盖说明**：本文件保留迁移前 DTASK 作为产品/UI 契约，但凡涉及 Demo 撮合、策略执行、回测、PnL 或 gateway 交易语义的任务，都不得按本文件旧实现执行。请改用 [`docs/windows-desktop-packaging/02-TASK-BREAKDOWN.md`](../windows-desktop-packaging/02-TASK-BREAKDOWN.md) 的 WDTASK-001 至 WDTASK-038。最终唯一执行引擎是 vn.py；DTASK-004/005/006/023 等旧任务中的 TypeScript/本地执行逻辑只能迁移、删除或改为 vn.py bridge 测试。

本清单面向能力较弱的实现模型。一次只执行一个 `DTASK`，完成并人工验收后才能进入下一个。任务只允许修改列出的文件范围；不能因为“顺手完善”修改其他模块、升级依赖或改 License Server 文档。

## 执行总规则

1. 开始前读取 `Agent.md`、本目录 `README.md`、`01-UPGRADE-SPEC.md`、`02-UI-SPEC.md`、`03-INTEGRATION-MATRIX.md`、`04-DATA-PNL-LOGS.md`，再读取任务依赖的现有文件。
2. 先检查 `git status`，保留用户已有改动；开始前输出理解、改动文件、依赖、验收命令和风险。
3. 先写测试/契约，再写最小实现；一次只处理一个行为。
4. 未得到用户明确授权，不修改代码。本文档本身只用于规划；当前交付不实现任何 DTASK。
5. 不新增未在现有项目或任务中批准的依赖；需要新依赖先停下说明。
6. 不把 secret 写入日志、测试快照、URL、localStorage、崩溃报告或提交记录。
7. 完成后运行列出的命令，更新 `docs/NEXT_SESSION.md`（若任务涉及本仓库），并报告实际结果；不要声称未运行的测试通过。
8. 每个任务只允许一个本地 commit，格式为 `feat(desktop): DTASK-xxx ...`；不要 push。

## 阶段 0：边界和契约

### DTASK-001：建立 Desktop 文档基线

目标：确认客户端与现有 License Server 的边界，建立 Desktop 升级文档入口。

允许修改：`docs/desktop-upgrade/*`。依赖：无。验收：文档链接有效；明确只文档、不改代码；没有新增 API/依赖。

### DTASK-002：定义统一领域对象与 vn.py profile 枚举

目标：为 `DEMO_VNPY/BACKTEST_VNPY/LIVE_VNPY`、连接状态、Instrument/Bar/Order/Trade/Position/AccountSnapshot/StrategyRun/PnlPoint/ActionEvent 定义共享契约。

允许修改：Desktop shared/contracts 模块及其测试。依赖：DTASK-001。验收：未知字段拒绝；UTC 时间、金额精度、模式字段测试覆盖；不导入 vn.py 或 UI。

### DTASK-003：定义 GatewayManifest 和 capability probe 契约

目标：定义动态连接表单、secret 字段、能力和版本信息的 manifest；把 datafeed/service 与 trading gateway 区分开。

允许修改：trading ports/contracts 及测试。依赖：DTASK-002。验收：字段 schema 可验证；secret 不出 DTO 日志；能力缺失可表达；不实现具体 gateway。

## 阶段 1：Demo 模式

### DTASK-004：Demo session 状态机（迁移前契约，不单独实现 TS 引擎）

目标：实现 session/profile 级 `DEMO_VNPY/BACKTEST_VNPY/LIVE_VNPY` 互斥、切换前停止 vn.py 策略和断开 gateway 的纯状态规则；不得实现 TS 撮合。

允许修改：mode domain/use case、unit tests。依赖：DTASK-002。验收：运行中不能热切换；Live secret 不被 Demo 读取；所有转换错误稳定。

### DTASK-005：确定性 Demo market data fixture（迁移到 vn.py）

目标：把固定时钟、instrument、tick 和 bar fixture 接入 vn.py `LocalFixtureGateway`，由 `vnpy_paperaccount` 完成 Demo 订单处理；不要新增 TypeScript market fixture 或撮合器作为最终数据源。

允许修改：Demo adapter、fixtures、tests。依赖：DTASK-002、DTASK-004。验收：无网络运行；同一 seed 结果相同；UTC/市场时区和 stale 标记正确。

### DTASK-006：Demo 撮合器与订单生命周期（禁止新增 TS 撮合器）

目标：验证 vn.py `vnpy_paperaccount` 提供提交、部分成交、完全成交、撤单、拒单和延迟；`LocalFixtureGateway` 只提供行情；TypeScript 只测试 bridge、幂等和事件投影。

允许修改：Demo trading adapter、tests。依赖：DTASK-002、DTASK-005。验收：重复 `client_request_id` 不重复下单；不访问真实 gateway；订单状态事件可重放。

### DTASK-007：Demo 数据隔离与重置

目标：隔离 Demo/Live store，支持 Demo 一键重置，不影响 Live 数据。

允许修改：local persistence、reset use case、tests。依赖：DTASK-004、DTASK-006。验收：重置只删除 Demo；Live secret 不进入 Demo；导出带模式标记。

## 阶段 2：连接与 secret

### DTASK-008：本机 secret vault port

目标：建立 OS keychain/加密 vault 的端口和脱敏引用，不在普通配置保存 secret 原文。

允许修改：secret port、local adapter、tests/docs。依赖：DTASK-002。验收：CRUD、删除、错误分类、日志脱敏；没有可用 keychain 时行为明确；不新增云端存储。

### DTASK-009：连接草稿与单 active 约束

目标：保存连接草稿、测试状态、启用/禁用/删除，并保证每客户端只有一个 active connection。

允许修改：connection domain/store/use case、tests。依赖：DTASK-003、DTASK-008。验收：并发启用不会产生两个 active；重启恢复为 DISCONNECTED；草稿不触发网络。

### DTASK-010：Manifest 驱动连接表单

目标：根据 manifest 渲染字段、校验必填和未知字段，隐藏 secret 原文。

允许修改：连接页面、组件、表单测试。依赖：DTASK-003、DTASK-009。验收：不为 gateway 写页面分支；字段错误可见；键盘和 aria-label 基础覆盖。

### DTASK-011：测试连接和 capability probe

目标：实现四通道（transport/market_data/trading/account）测试结果、耗时、错误和能力展示。

允许修改：connection application、adapter port、API/UI tests。依赖：DTASK-009、DTASK-010。验收：测试不会启用连接或下单；失败可重试；结果不包含 secret。

### DTASK-012：Live 启用和危险操作确认

目标：实现 Live 启用、策略启动、删除 secret、断开等确认流程和二次校验。

允许修改：UI/use case/tests。依赖：DTASK-011。验收：确认内容含模式、gateway、账户脱敏标识和影响；取消不改变状态；刷新不重复动作。

## 阶段 3：vn.py 对接

### DTASK-013：vn.py 版本与 P0 gateway probe

目标：锁定实际 vn.py/gateway 版本，完成 Demo、CTP 和产品确认的 XTP（如适用）manifest 与安装检查。

允许修改：integration manifests、environment docs、probe tests。依赖：DTASK-003、DTASK-011。验收：缺包可解释；不把未验证 gateway 标为已支持；记录版本。

### DTASK-014：CTP adapter 连接和行情

目标：实现 CTP 的 connect、disconnect、subscribe、tick、历史 bar 和时区映射。

允许修改：CTP adapter、mapping、integration tests。依赖：DTASK-013。验收：使用 sandbox/仿真环境；断线/stale 正确；不在 UI 直接调用 vn.py。

### DTASK-015：首个真实 gateway 交易闭环

目标：完成已验证 P0 gateway 的下单、成交、撤单、拒单和账户查询。

允许修改：gateway adapter、normalized mapper、integration tests。依赖：DTASK-014。验收：client request 幂等；订单与成交可关联；真实账号手工验收记录，不提交 secret。

### DTASK-016：P1 gateway manifest 扩展

目标：按矩阵逐个加入 P1 gateway 的 manifest 和 capability probe，不承诺未经验证的交易能力。

允许修改：manifest、安装说明、probe tests。依赖：DTASK-013。验收：每个 gateway 有 package/version/docsUrl；datafeed/service 分类正确；一个任务只加一个 gateway。

## 阶段 4：工作区 UI

### DTASK-017：全局壳层和连接状态条

目标：实现左导航、模式徽章、连接名、四通道状态、风险告警和响应式折叠。

允许修改：layout/navigation/status components、visual tests。依赖：DTASK-004、DTASK-009。验收：所有页面能看出 Demo/Live 和连接；窄屏无重叠；图标按钮有 tooltip。

### DTASK-018：总览页账户和策略摘要

目标：实现总览摘要、策略列表、风险告警、最近订单/成交/日志 tab。

允许修改：overview page/components/tests。依赖：DTASK-002、DTASK-017、DTASK-015。验收：loading/empty/error/success 状态完整；摘要显示来源和时间；不虚构缺失值。

### DTASK-019：行情页和 K 线数据状态

目标：实现自选、K 线、盘口、来源/时区/延迟/stale 角标和历史加载。

允许修改：market page/chart adapter/tests。依赖：DTASK-005、DTASK-014、DTASK-017。验收：实时与历史来源可见；缺口不静默拼接；断线不产生未来数据。

### DTASK-020：交易页和订单详情

目标：实现统一下单表单、订单/成交/持仓表、撤单确认和状态时间线。

允许修改：trading page/components/tests。依赖：DTASK-006、DTASK-015、DTASK-017。验收：字段由 instrument capability 决定；Live 有确认；重复提交幂等；拒单原因可读。

### DTASK-021：策略页和策略生命周期

目标：实现策略实例筛选、启动/暂停/停止、参数摘要、心跳和关联订单。

允许修改：strategy page/use case/tests。依赖：DTASK-002、DTASK-015。验收：运行中参数不可直接改；停止后变更有摘要；策略启动受模式/连接状态约束。

## 阶段 5：PnL、日志与质量

### DTASK-022：normalized store 和事件去重

目标：持久化订单、成交、持仓、账户、事件并支持 gateway event 去重和重启恢复。

允许修改：local database/repositories/tests。依赖：DTASK-002、DTASK-015。验收：写入顺序稳定；重复事件不重复记账；UI 刷新不产生幽灵订单。

### DTASK-023：vn.py PnL 结果投影（禁止独立本地交易口径）

目标：接收并投影 vn.py engine 的已实现/未实现/策略归因/回撤、费用、乘数、币种和 calculation version；本地重算只能作为审计对账，不能成为交易页面权威值。

允许修改：pnl domain/calculator/tests。依赖：DTASK-022。验收：固定样例覆盖开平、部分成交、费用、无归因和 stale 价格；账户与策略 PnL 分开。

### DTASK-024：PnL 页面与筛选

目标：实现累计曲线、日 PnL、回撤、按模式/连接/策略/日期筛选和成交展开。

允许修改：pnl page/chart/components/tests。依赖：DTASK-023、DTASK-017。验收：Demo/Live 默认不混图；图例和 hover 显示币种、时间、新鲜度；无数据状态明确。

### DTASK-025：动作日志和系统日志

目标：实现结构化动作事件、关联跳转、筛选、虚拟列表、脱敏 JSON 复制/导出。

允许修改：event store/log page/redaction/tests。依赖：DTASK-022、DTASK-017。验收：订单/策略可双向跳转；secret/token/完整账户号不出日志；大数据量不一次性渲染。

### DTASK-026：本地审计导出与 Demo 重置 UI

目标：实现按模式/连接/策略/时间导出和 Demo 重置确认。

允许修改：export/reset UI/use case/tests。依赖：DTASK-007、DTASK-025。验收：导出范围可见；secret 不在文件；Demo 重置不影响 Live。

### DTASK-027：端到端 MVP 回归

目标：覆盖 Demo 无网络闭环、Live sandbox gateway、K 线来源、PnL、日志、安全确认和重启恢复。

允许修改：E2E/fixtures/必要的当前模块小修复。依赖：DTASK-001 至 DTASK-026。验收：lint、typecheck、unit、integration、E2E/build 全通过；没有未解释 flaky 测试。

## 阶段 6：明确后置

### DTASK-101：多账户/多 active connection

前置：MVP 真实用户验证和新的数据归因 ADR。不能在 MVP 任务中偷偷开放。

### DTASK-102：云端同步交易日志

前置：隐私、加密、保留期和用户授权决定。默认不上传交易数据。

### DTASK-103：自动重连后策略恢复

前置：重复下单、订单对账和风控设计。默认只恢复查询和行情，不自动恢复策略下单。
