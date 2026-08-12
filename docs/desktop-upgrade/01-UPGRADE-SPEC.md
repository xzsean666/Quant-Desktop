# Quant Desktop 升级规格

## 1. 产品决定

Quant Desktop 是本地优先的中国市场量化交易客户端。它通过 vn.py 的交易 gateway 连接用户自己的柜台/券商，策略、行情缓存、订单状态、账户快照和 PnL 在本机处理。UI 统一描述“交易连接”，不把所有连接都称为 crypto exchange；具体市场类型由 gateway capability 展示。

MVP 的硬约束：

1. 一个客户端只有一个 active connection。可以保存多个连接草稿，但只能启用一个。
2. 支持 `DEMO` 和 `LIVE` 两种运行模式。Demo 永远不触达真实 gateway、真实网络或真实凭据。
3. Live 连接必须由用户明确选择、测试连接并二次确认后启用；启动策略前必须再次确认模式和连接名称。
4. API key、secret、账户密码、证书和柜台地址全部是本机 secret；不上传 License Server，不写普通日志，不进入前端埋点。
5. UI 的订单、持仓、账户、K 线和日志必须标注数据时间、来源、连接状态和是否 Demo。
6. 交易能力采用 adapter capability 声明，不在页面中硬编码某个套餐或某个交易所的特殊分支。

## 2. 目标用户与主要流程

### 2.1 首次使用

`选择模式 -> Demo 直接进入 / Live 选择 gateway -> 填写字段 -> 校验字段 -> 测试连接 -> 显示能力和风险 -> 用户确认 -> 进入工作区`

### 2.2 Demo 调试

Demo 提供确定性的行情时间序列、账户余额、订单撮合延迟和事件日志。用户可以提交、撤销订单和启动策略，但所有结果只写入本地 Demo 数据库/内存存储。页面顶部、连接卡片、订单详情和导出文件都带 `DEMO` 标记。

### 2.3 Live 交易

`启动客户端 -> 恢复上次连接但保持 DISCONNECTED -> 测试/连接 -> 拉取账户与合约 -> 订阅行情 -> 启动策略 -> 监控订单/持仓/PnL -> 停止策略 -> 断开`

默认不自动重连并恢复下单。网络中断后只允许恢复行情和账户查询；恢复交易前必须由用户确认，避免重复下单。

## 3. 运行模式与状态机

### 3.1 模式

| 模式 | 真实网络 | 真实订单 | 数据 | UI 标记 |
| --- | --- | --- | --- | --- |
| `DEMO` | 禁止 | 模拟撮合 | 固定 fixture + 可控时钟 | 黄色 `DEMO` 横幅和连接徽章 |
| `LIVE` | 由 adapter 决定 | 允许，但受风控确认 | gateway/本地缓存 | 红色风险提示，连接名和 gateway |

模式是 session 级别，并写入每条订单、成交、策略运行和日志事件。切换模式必须停止运行中的策略并断开连接；不能在一个运行实例中热切换。

### 3.2 连接状态

`DRAFT -> TESTING -> CONNECTED -> DEGRADED -> DISCONNECTING -> DISCONNECTED`  
失败状态带 `last_error_code`、`last_error_at` 和可重试建议。`CONNECTED` 不代表行情、交易和账户三个子通道都正常，必须分别显示：

- `transport`：TCP/API 会话。
- `market_data`：行情订阅和最近更新时间。
- `trading`：报单/撤单能力。
- `account`：资金、持仓和委托查询。

## 4. 功能范围

### MVP 必须有

- Demo 数据源和确定性撮合器。
- 单连接 onboarding、字段 schema、测试连接、启用/禁用、断开和删除本机 secret。
- 统一仪表盘：连接状态、账户摘要、策略摘要、风险告警、最新事件。
- K 线：周期切换、加载更多、实时更新、数据源和延迟显示。
- 订单/成交/持仓：统一字段、状态筛选、撤单确认、订单详情和错误原因。
- 策略中心：策略实例状态、启动/暂停/停止、参数只读摘要、运行时长和 PnL。
- PnL：累计曲线、日内曲线、已实现/未实现、回撤、按策略和连接筛选。
- 动作日志和系统日志：时间、级别、来源、关联策略/订单、可复制错误详情。
- 本地审计导出（CSV/JSON），Demo 和 Live 明确分开。
- 连接、订单和策略的安全确认与危险操作保护。

### 不在 MVP

- 多交易所/多账户同时 active。
- 跨账户复制、组合路由、自动切换柜台。
- 云端保存 API 凭据、云端策略执行、云端 PnL 计算。
- 手机端、社交功能、支付、实时协同。
- 自建行情服务器或对所有市场统一做 tick 合成；先使用 vn.py 能力和本地缓存。

## 5. 与 License Server 的边界

Desktop 启动时可以使用现有 License API 验证产品和 Feature；交易 gateway 不经过 License Server 代理。License Server 不接收以下内容：原始 API key/secret、账户余额、订单、成交、持仓、K 线、策略参数、PnL 和动作日志。若未来需要云端审计，必须新建数据最小化 ADR，默认关闭。

## 6. 交易连接架构

采用本地 adapter 端口：

```text
UI -> application use case -> trading ports -> vn.py gateway adapter
                                      |-> Demo adapter
                                      |-> local persistence
                                      |-> event bus
```

UI 不直接导入 vn.py，不直接读取 secret，不直接拼柜台字段。每个 gateway 提供 manifest：`id`、显示名、市场、必填字段 schema、secret 字段、能力、时区、安装包、文档 URL 和版本约束。页面由 manifest 渲染，未知字段默认拒绝。

统一交易对象：`Instrument`、`Tick`、`Bar`、`Order`、`Trade`、`Position`、`AccountSnapshot`、`StrategyRun`、`PnlPoint`、`ActionEvent`。保留 `raw_gateway` 仅供 debug 且默认不展示、不进入普通日志。

## 7. 行情与 K 线决策

### 7.1 推荐分层

1. **实时行情**：优先从当前 active vn.py gateway 的 `subscribe`/事件流获取。这样符号映射、交易时段和连接状态与下单一致。
2. **最近 K 线**：优先使用 gateway 提供的历史查询；若 gateway 不支持或质量不足，从配置的数据服务（如 RQData/XtQuant/TuShare 等）拉取并写入本地缓存。
3. **长历史/回测数据**：使用独立 datafeed 或本地已校验 Dataset，不让交易 gateway 承担大批量历史下载。
4. **缺口回补**：先查本地缓存 checksum/时间范围，再按缺口请求 datafeed；不得静默混合不同复权、时区或合约版本。

### 7.2 为什么不是“只用 API key 直连行情”

交易 API 的账号权限、合约映射、交易日历和行情质量并不统一。实时交易行情必须和订单连接一致；但历史 K 线经常需要独立 datafeed 才能满足跨度、复权和回补要求。因此 UI 统一，数据源按能力选择，并在图表显示 `source`、`as_of`、`timezone`、`adjustment` 和延迟。

### 7.3 数据质量规则

- 所有时间转换到 UTC 存储，按市场时区展示。
- Bar 的 `open/high/low/close/volume` 经过基本约束校验；发现倒序、重复或缺口要显示告警。
- 合约/股票代码使用 canonical symbol，同时保存 gateway symbol mapping。
- 断线期间不伪造实时数据；图表明确显示 stale 状态。

## 8. 账户、订单和 PnL 决策

- 账户余额、可用资金、保证金、持仓和委托状态：以 active gateway 的查询/事件为权威。
- 成交后的已实现 PnL：由本地统一计算器根据成交、费用、乘数和币种计算，并与 gateway 结算字段做差异提示。
- 未实现 PnL：由本地持仓 + 最新可靠 tick/bar 计算；行情 stale 时标记估算过期。
- 策略 PnL：订单和成交必须带 `strategy_id`；无法归因的手工订单放入 `UNASSIGNED`，不得平均摊给策略。
- 账户总 PnL 与策略 PnL 分开显示；不能把 Demo 模拟收益和 Live 收益放在同一条默认曲线。
- 所有撤单、拒单、断线、风控阻断和手动操作都是动作事件，关联 `order_id`、`strategy_run_id` 和 request id。

## 9. 安全与隐私

- Secret 优先放 OS keychain（Windows Credential Manager、macOS Keychain、Linux Secret Service）；无 keychain 时使用本地加密 vault，密钥由用户口令或系统保护密钥派生。
- 普通配置只保存 secret 引用和已脱敏摘要（例如末四位）；禁止保存原文到 localStorage、URL、崩溃报告、截图和日志。
- 测试连接只返回 capability 和脱敏账户标识，不回显 secret。
- Live 下单按钮、启动策略、切换 active connection、删除 secret 都需要二次确认；危险操作不能只靠颜色区分。
- Demo adapter 与 Live adapter 在依赖图和运行时配置上隔离；Demo 不得读取 Live secret。

## 10. 可观测性与故障语义

每个事件有 `event_id`、`occurred_at`、`mode`、`connection_id`、`source`、`severity`。日志脱敏且本地可查询。连接断开、行情 stale、订单拒绝和 PnL 数据缺口必须是可见状态，而不是静默重试。

| 故障 | UI 行为 | 交易行为 |
| --- | --- | --- |
| gateway 断开 | connection banner + 子通道状态变红 | 禁止新下单；允许用户查询本地快照 |
| 行情 stale | 图表显示最后更新时间和 stale | 风控可阻止依赖行情的策略 |
| 账户查询失败 | 保留上次快照并标注时间 | 不把旧资金当作可用资金；新策略启动需确认 |
| 订单拒绝 | 订单状态 `REJECTED`，展示规范化原因和 raw id | 不自动重试，除非用户/策略显式配置 |
| 本地数据库损坏 | 进入只读恢复页并导出诊断 | 禁止启动 Live 策略 |

## 11. MVP 验收

产品验收必须覆盖：

1. Demo 模式在无网络、无 secret、无 vn.py 安装时可启动；订单生命周期可重复。
2. Live 连接只允许一个 active；填写错误、测试失败、断线和手动断开都有可见状态。
3. 至少一个已验证 gateway 完成连接、订阅行情、查账户、下单/撤单和成交回报的端到端演示。
4. K 线能够说明来源、时区、复权和最后更新时间；断线不会伪造新数据。
5. 策略 PnL 可按策略、日期和模式筛选，未归因订单不会丢失。
6. 动作日志能从策略运行跳转到订单/成交，导出内容不包含 secret。
7. 关键危险操作有确认、幂等和错误恢复；刷新页面不重复下单。
8. 通过本目录 `05-TASKS.md` 对应的测试、类型检查、lint 和手工验收。

