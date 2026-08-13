# 行情、账户、PnL 与日志数据方案

> **权威来源规则**：订单、成交、持仓、账户、行情、策略状态、回测交易和 PnL 的交易语义全部来自 vn.py engine。下表中的 normalized/derived store 是 UI 查询和审计投影，不是第二个交易执行引擎；TypeScript 不得自行撮合、回测或覆盖 vn.py 结果。

## 1. 本地数据分层

| 层 | 内容 | 权威来源 | 保留策略 |
| --- | --- | --- | --- |
| event stream | tick、bar、order、trade、account、connection、strategy、backtest | vn.py engine | 实时/回测；写入带 engine/runtime/protocol 的事件日志 |
| normalized store | canonical instrument、订单、成交、持仓、账户快照 | vn.py event bridge + normalizer | 长期本地保留，带 schema/version；只读投影 |
| derived store | vn.py 返回的 PnL point、drawdown、指标、策略聚合 | vn.py engine result + read-model projection | 可重放/审计；不能改变 vn.py 权威结果 |
| raw diagnostic | gateway 原始响应（脱敏） | adapter | 默认短期、用户主动开启 |

所有记录带 `mode`、`connection_id`、`occurred_at`、`received_at`、`source`、`schema_version`。金额和数量使用定点/decimal 语义，避免浮点累计误差。

## 2. K 线和行情来源策略

实时行情走 active trading gateway；历史和长跨度走 gateway history 或独立 datafeed，按 `04` 的优先级和缺口回补策略。每个 Bar 记录：

`symbol`、`gateway_symbol`、`interval`、`open/high/low/close/volume`、`turnover?`、`bar_start`、`bar_end`、`timezone`、`adjustment`、`source`、`is_final`、`quality_flags`。

不能把不同来源、不同复权口径的 Bar 静默拼成一条曲线。切换来源必须刷新图表并显示标记。

## 3. 账户与交易实体

### AccountSnapshot

`account_id`（脱敏）、`balance`、`equity`、`available`、`margin_used`、`margin_available`、`realized_pnl`、`unrealized_pnl`、`currency`、`as_of`、`source`、`stale_after`。

### Order

`order_id`、`gateway_order_id`、`strategy_id?`、`strategy_run_id?`、`symbol`、`side`、`offset`、`order_type`、`price?`、`quantity`、`filled_quantity`、`status`、`submitted_at`、`updated_at`、`mode`、`client_request_id`、`reject_code?`。

### Trade

`trade_id`、`gateway_trade_id`、`order_id`、`strategy_id?`、`symbol`、`side`、`offset`、`price`、`quantity`、`fee`、`fee_currency`、`multiplier`、`traded_at`、`mode`。

### Position

`symbol`、`direction`、`quantity`、`today_quantity?`、`yesterday_quantity?`、`avg_price`、`last_price?`、`unrealized_pnl?`、`as_of`、`source`。

## 4. PnL 计算

### 4.1 口径

PnL 的权威计算由 vn.py engine 完成。TypeScript 只能显示 engine 返回的 realized/unrealized/equity/drawdown 和策略归因结果；若需要本地重算，只能作为明确标记的审计对账，不得作为交易页面默认值。

- 已实现 PnL 由 vn.py engine 根据平仓成交、开仓成本、乘数、费用和币种转换计算。
- 未实现 PnL 由 vn.py engine 使用持仓成本和最新可靠价格计算；stale 价格不能伪装成实时。
- 策略 PnL 只聚合带同一 `strategy_id`/`strategy_run_id` 的订单和成交。
- 无法归因的成交属于 `UNASSIGNED`，单独显示。
- 账户 PnL 可与 gateway 字段并列：`local_calculated`、`gateway_reported`、`difference`。

### 4.2 PnlPoint

`point_id`、`mode`、`connection_id`、`strategy_id?`、`strategy_run_id?`、`timestamp`、`equity`、`realized_pnl`、`unrealized_pnl`、`total_pnl`、`drawdown`、`currency`、`price_freshness`、`calculation_version`。

曲线默认按事件/固定时间桶增量生成；重启后可从 normalized store 重算。修改费用、乘数或归因规则会增加 calculation version，历史结果不可静默覆盖。

## 5. 动作日志与系统日志

### ActionEvent

`event_id`、`occurred_at`、`mode`、`connection_id`、`severity`、`actor`（user/strategy/system）、`action_type`、`result`、`message`、`strategy_id?`、`strategy_run_id?`、`order_id?`、`trade_id?`、`request_id?`、`metadata`（白名单）。

动作类型至少包括：连接测试/启用/断开、订阅/取消订阅、策略启动/暂停/停止、下单/撤单/拒单、风控阻断、行情 stale、账户查询失败、PnL 重算、导出。

### 脱敏规则

禁止记录原始 API key、secret、密码、证书、session token、完整账户号、完整 presigned URL、机器 fingerprint。gateway raw response 默认只保留白名单字段和 hash。

## 6. 重放、幂等与一致性

- 每个外部订单请求有 `client_request_id`；重复提交返回既有本地 Order，不再次调用 gateway。
- adapter 事件去重使用 `gateway_event_id`；没有 id 时使用稳定字段 hash + 时间窗口并标记低可信。
- 本地写入顺序：接收事件 -> 持久化原子记录 -> 更新派生 PnL -> 发布 UI event。
- UI 刷新从 store 读取，不能依赖内存状态而显示幽灵订单。
- 断线重连后先同步账户/订单，再恢复行情；策略恢复需人工确认。

## 7. 导出与删除

用户可按模式、连接、时间和策略导出 CSV/JSON。导出前显示范围和是否包含 raw diagnostic。删除 secret 不删除订单、成交和 PnL；删除本地交易数据前必须二次确认并生成本地审计事件。Demo 数据允许一键重置，但不能影响 Live 数据。
