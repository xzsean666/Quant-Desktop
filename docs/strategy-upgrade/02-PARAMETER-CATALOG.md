# 可视化策略参数目录

本目录是生成器的第一版白名单。参数不是“越多越好”：模板只能暴露已经在 renderer、schema、回测和 Demo 中实现的字段。以下默认值是可复现的起点，不是推荐的投资参数，也不构成收益承诺。

## 1. 公共参数（所有模板）

| 参数 | 类型/范围/默认 | 说明 | 风险与依赖 |
| --- | --- | --- | --- |
| `template_id` | enum：`dual_thrust_ema_atr`、`ma_cross_atr`、`breakout_atr`、`bollinger_mean_reversion`、`grid_inventory`；必填 | 选择白名单模板 | 变更会重生成整个策略；不同模板不可直接比较参数 |
| `symbol` | instrument enum；默认 Demo 的 `IF2406.CFFEX` | 交易标的 | 必须匹配 gateway capability、交易时段、乘数、tick、最小手数 |
| `bar_interval` | enum `1m/5m/15m/30m/1h/1d`；默认 `5m` | 信号 K 线周期 | 周期越短噪声和订单频率越高；历史数据必须真实支持 |
| `warmup_bars` | int 0-5000；默认 100 | 指标初始化所需历史 bar 数 | 太小导致 NaN/假信号；必须至少覆盖最长窗口和 ATR 初始化 |
| `session_start` | HH:MM；默认 `09:35` | 允许开仓的本地市场时间 | 必须带 timezone；跨夜时段需额外 session end 规则 |
| `session_end` | HH:MM；默认 `14:55` | 禁止新开仓的截止时间 | 收盘前应处理撤单/平仓策略；不能把时区当 UTC |
| `allow_overnight` | bool；默认 `false` | 是否允许持仓跨交易日 | 依赖品种交易规则和保证金；期货换月/结算日需阻断 |
| `enable_long` | bool；默认 `true` | 启用多头信号 | 股票/期货能力不同；必须检查 instrument capability |
| `enable_short` | bool；默认 `false` | 启用空头信号 | 现货通常不可裸空；禁用时 renderer 不生成空头订单 |
| `signal_on` | enum `BAR_CLOSE`/`NEXT_BAR_OPEN`；默认 `NEXT_BAR_OPEN` | 信号确认和下单时点 | `BAR_CLOSE` 不能使用尚未完成 bar；必须显式记录避免未来函数 |

## 2. 信号指标参数

### 2.1 移动平均与趋势

| 参数 | 类型/范围/默认 | 说明 | 风险与依赖 |
| --- | --- | --- | --- |
| `ma_type` | enum `SMA/EMA/WMA/KAMA`；默认 `EMA` | 均线计算方式 | EMA/WMA 对近期价格更敏感；KAMA 需确认运行库支持 |
| `fast_window` | int 2-500；默认 10 | 快速均线窗口 | 必须 `< slow_window`；过小提高噪声和换手 |
| `slow_window` | int 3-2000；默认 30 | 慢速均线窗口 | 越大信号滞后；必须小于可用回溯长度 |
| `trend_filter_window` | int 0-2000；默认 0 | 更高周期趋势过滤，0 表示关闭 | 开启后需要额外历史数据；禁止隐式混用不同 timeframe |
| `ema_window` | int 2-2000；默认 30 | `dual_thrust_ema_atr` 模板的 EMA 趋势过滤窗口 | 仅作为该模板的明确别名；不能与 `trend_filter_window` 同时生效 |
| `momentum_window` | int 2-500；默认 20 | ROC/MOM 动量回溯窗口 | 需先定义缺失值和百分比单位 |
| `momentum_threshold` | float -1.0-1.0；默认 0.0 | 动量过滤阈值 | 依赖 momentum 指标口径；资产价格尺度不能直接比较 |

### 2.2 突破与通道

| 参数 | 类型/范围/默认 | 说明 | 风险与依赖 |
| --- | --- | --- | --- |
| `lookback_window` | int 2-1000；默认 20 | 最高/最低通道回溯长度 | 需排除当前 bar（例如 `high.shift(1)`）；否则会未来数据泄漏 |
| `entry_window` | int 2-1000；默认 20 | 入场突破窗口 | 必须不大于可用历史；与 `exit_window` 可不同 |
| `exit_window` | int 1-1000；默认 10 | 出场突破窗口 | 必须明确使用 high/low 还是 close |
| `k1` | float 0.0-2.0；默认 0.5 | Dual Thrust 上轨系数 | 常与 `k2` 配对；过大可能长期无信号 |
| `k2` | float 0.0-2.0；默认 0.5 | Dual Thrust 下轨系数 | 需要定义 range 计算：`max(HH-LC, HC-LL)` 等 |
| `donchian_include_current` | bool；默认 `false` | 通道是否包含当前 bar | 生产默认必须 false，true 需阻断并解释未来函数风险 |
| `breakout_buffer_ticks` | int 0-100；默认 0 | 突破价额外缓冲 tick 数 | 乘以 instrument tick；滑点和流动性可能令信号无法成交 |

### 2.3 波动率、ATR 与布林带

| 参数 | 类型/范围/默认 | 说明 | 风险与依赖 |
| --- | --- | --- | --- |
| `atr_window` | int 2-500；默认 14 | ATR 平均真实波幅窗口 | 必须 `<= warmup_bars`；不同库的 Wilder/SMA 口径需固定 |
| `atr_multiplier` | float 0.1-20.0；默认 2.0 | ATR 止损/通道倍数 | 与价格单位、乘数和跳动配合；过小会频繁止损 |
| `atr_filter_min` | float 0.0-10.0；默认 0.0 | 最低波动率过滤（ATR/price） | 低波动时不交易；需明确百分比而非绝对价格 |
| `bollinger_window` | int 2-500；默认 20 | 布林带窗口 | 需与 `bollinger_stddev` 同时存在 |
| `bollinger_stddev` | float 0.1-10.0；默认 2.0 | 布林带标准差倍数 | 标准差样本口径需固定；极端行情可能扩大带宽 |
| `volatility_window` | int 2-500；默认 20 | 年化/窗口波动率估计周期 | 需定义收益频率和年化因子，不能跨周期直接复用 |
| `volatility_max` | float 0.0-10.0；默认 0.0（关闭） | 波动率上限过滤 | 开启时需提供数据新鲜度；高波动跳空仍可能超出风险 |

## 3. 仓位与风险参数

| 参数 | 类型/范围/默认 | 说明 | 风险与依赖 |
| --- | --- | --- | --- |
| `position_sizing` | enum `FIXED_SIZE/RISK_PERCENT/ATR_RISK/EQUITY_PERCENT`；默认 `FIXED_SIZE` | 仓位计算方法 | 必须使用账户快照和 instrument multiplier；数据过期时拒绝下单 |
| `fixed_size` | int 1-1,000,000；默认 1 | 固定手数/股数 | 必须是 min_volume 的整数倍且不超过 max_volume |
| `risk_per_trade` | float 0.0001-0.05；默认 0.005 | 单笔风险占权益比例 | 需要止损距离、乘数和可用资金；不是收益目标 |
| `atr_risk_amount` | float 0-1,000,000；默认 0 | 每 ATR 风险金额 | `position_sizing=ATR_RISK` 时必填；不能与负余额结合 |
| `equity_percent` | float 0.001-1.0；默认 0.1 | 按权益占比配置名义仓位 | 需要价格、乘数、汇率和保证金模型 |
| `max_position` | int 0-1,000,000；默认 5 | 策略净持仓上限 | 0 表示禁止开仓；必须小于账户/品种上限 |
| `max_notional` | float 0-1e12；默认 0 | 名义金额上限，0 表示不启用 | 需要货币换算；不能替代交易所风险规则 |
| `max_daily_loss` | float 0-1e12；默认 0 | 当日亏损熔断阈值 | 达到后撤单、禁止新开仓并记录事件；必须区分 Demo/Live |
| `max_drawdown_stop` | float 0-1.0；默认 0.1 | 策略级回撤停止比例 | 回撤基准和重置时间必须固定；触发后不能自动复活 |
| `max_consecutive_losses` | int 0-100；默认 0 | 连续亏损次数熔断，0 关闭 | 需要定义部分成交和跨日统计规则 |
| `max_orders_per_minute` | int 1-10,000；默认 10 | 订单频率限制 | 由引擎硬限制，策略不能覆盖；防止循环下单 |

## 4. 出场、止损和保护

| 参数 | 类型/范围/默认 | 说明 | 风险与依赖 |
| --- | --- | --- | --- |
| `stop_mode` | enum `NONE/PRICE_PERCENT/ATR/TRAILING_ATR/BREAK_EVEN`；默认 `ATR` | 保护性止损算法 | `NONE` 在 Live 默认阻断，除非人工确认并有账户级保护 |
| `stop_loss_percent` | float 0.0001-0.5；默认 0.02 | 固定百分比止损 | 与 ATR 模式互斥；跳空无法保证按止损价成交 |
| `atr_stop_multiplier` | float 0.1-20.0；默认 2.0 | ATR 止损倍数 | 必须依赖 `atr_window`；开仓前必须可计算 |
| `trailing_atr_multiplier` | float 0.1-20.0；默认 3.0 | 跟踪止损 ATR 倍数 | 只能收紧不能放宽；需持仓最高/最低价状态 |
| `take_profit_mode` | enum `NONE/R_MULTIPLE/ATR`；默认 `R_MULTIPLE` | 止盈方式 | 与 stop 模式配对；缺少止损距离时阻断 |
| `take_profit_r` | float 0.1-20.0；默认 2.0 | 以初始风险 R 为单位止盈 | 需要固定初始风险；部分成交需按剩余量处理 |
| `take_profit_atr_multiplier` | float 0.1-20.0；默认 4.0 | ATR 倍数止盈 | 必须与 ATR 口径和持仓方向一致 |
| `break_even_trigger_r` | float 0.1-10.0；默认 1.0 | 盈亏达到 R 后移动保本 | 需加手续费/滑点缓冲，不能假定无成本 |
| `flatten_before_close_minutes` | int 0-240；默认 5 | 收盘前强平/撤单提前量 | 依赖交易日历；夜盘和节假日必须单测 |
| `cancel_unfilled_after_seconds` | int 0-86,400；默认 0 | 未成交限价单自动撤单 | 0 表示交给引擎；必须防止撤单和成交竞态 |

## 5. 执行与成本参数

| 参数 | 类型/范围/默认 | 说明 | 风险与依赖 |
| --- | --- | --- | --- |
| `order_type` | enum `MARKET/LIMIT/POST_ONLY`；默认 `LIMIT` | 下单类型 | 受 gateway capability 限制；Market 需估算冲击成本 |
| `limit_offset_ticks` | int -100-100；默认 0 | 相对信号价的限价 tick 偏移 | 方向必须正确；过于被动会漏成交 |
| `slippage_ticks` | float 0-100；默认 1.0 | 回测/Demo 成交滑点 | 必须按方向和 tick 计算；不是实盘保证值 |
| `commission_rate` | float 0-0.1；默认 0.0003 | 按成交金额或费率收取的手续费 | 必须同时指定收费口径；期货可能按手计费 |
| `commission_per_contract` | float 0-100,000；默认 0 | 每手固定手续费 | 与 rate 二选一或明确叠加规则 |
| `max_order_quantity` | int 1-1,000,000；默认 100 | 单笔委托上限 | 超出必须拆单或拒绝，不能静默放大 |
| `min_order_interval_ms` | int 0-3,600,000；默认 1000 | 两次下单最小间隔 | 引擎和 gateway 可能有更严格流控 |
| `cancel_on_stop` | bool；默认 `true` | 停止策略时撤销未成交订单 | Live 默认必须 true，撤单失败应显示 ERROR |
| `client_request_id_mode` | enum `DETERMINISTIC/UUID`；默认 `DETERMINISTIC` | 订单幂等 key 生成方式 | 同一 bar/信号不可重复下单；重启恢复需要持久化 |

## 6. 数据与回测参数

| 参数 | 类型/范围/默认 | 说明 | 风险与依赖 |
| --- | --- | --- | --- |
| `lookback_duration` | enum `30d/90d/180d/1y/3y/custom`；默认 `180d` | 回测读取多长历史 | 必须转换成数据集时间区间并展示时区 |
| `data_frequency` | enum `TICK/1m/5m/15m/1h/1d`；默认 `5m` | 回测数据粒度 | 信号周期和撮合粒度必须一致或有明确聚合规则 |
| `dataset_id` | 已发布 Dataset enum；默认 Demo fixture | 数据来源 | 记录 version/checksum；不得使用未经版本化的最新数据 |
| `dataset_version` | immutable version；必填 | 可复现实验版本 | 数据版本变化必须创建新 run，不覆盖旧结果 |
| `timezone` | IANA timezone；默认 `Asia/Shanghai` | bar/session 时间解释 | 不允许用本地机器时区隐式替代 |
| `adjustment` | enum `NONE/PRE/POST`；默认 `NONE` | 现货复权口径 | 期货通常为 NONE；不同口径结果不可直接比较 |
| `missing_bar_policy` | enum `FAIL/SKIP/FORWARD_FILL_LIMITED`；默认 `FAIL` | 数据缺口处理 | 不能无提示 forward fill；缺口应进入 metrics warning |
| `initial_capital` | float 1,000-1e12；默认 1,000,000 | 回测初始资金 | 需指定 currency、保证金和购买力模型 |
| `margin_mode` | enum `CASH/MARGIN_FIXED/MARGIN_PERCENT`；默认 `CASH` | 资金占用模型 | 与品种规则和 multiplier 绑定，不能用现金模型冒充期货 |
| `random_seed` | int 0-2^31-1；默认 42 | 随机撮合/抽样种子 | 实盘不应依赖随机信号；报告需记录 seed |
| `walk_forward_splits` | int 1-20；默认 1 | 样本内/样本外切分数量 | 生成器只负责切分，不自动宣称参数最优 |

## 7. 网格专用参数

| 参数 | 类型/范围/默认 | 说明 | 风险与依赖 |
| --- | --- | --- | --- |
| `grid_step_ticks` | int 1-10,000；默认 5 | 相邻网格的 tick 间距 | 与 `grid_step_percent` 二选一；必须满足 instrument 最小价格变动 |
| `grid_step_percent` | float 0.0001-0.5；默认 0.005 | 相邻网格的百分比间距 | 与 tick 间距二选一；需明确价格变化后的锚定规则 |
| `grid_levels` | int 1-100；默认 10 | 锚点两侧网格层数 | 层数越多占用资金和挂单数越高；受 max position/notional 限制 |
| `anchor_mode` | enum `SESSION_OPEN/MID_PRICE/VWAP/MANUAL`；默认 `SESSION_OPEN` | 网格锚定价来源 | `MANUAL` 必须保存价格和时间；stale/断线时禁止自动重锚定 |
| `max_inventory_hold_minutes` | int 1-100,000；默认 240 | 单次库存最长持有时间 | 到期应撤单/减仓并记录原因；跨夜需额外确认 |
| `recenter_threshold_levels` | int 0-100；默认 0 | 偏离锚点多少层后重建网格，0 表示关闭 | 重建会取消/重挂订单，必须幂等且不能造成订单风暴 |

## 8. 模板组合

### 8.1 `dual_thrust_ema_atr`（趋势突破，推荐 example）

信号：上一窗口 range 计算上下轨，收盘突破并通过 EMA 趋势过滤；仓位按固定手数或 ATR 风险计算；ATR 止损、R 倍数止盈；收盘前撤单/平仓。

启用参数：公共参数 + `lookback_window`、`k1`、`k2`、`ma_type`、`trend_filter_window`、`atr_window`、`atr_stop_multiplier`、`take_profit_r`、仓位/执行参数。

### 8.2 `ma_cross_atr`（均线交叉）

信号：快均线上穿慢均线做多，下穿做空/平仓；可加动量和更高周期趋势过滤；ATR 止损和仓位上限。

启用参数：公共参数 + `ma_type`、`fast_window`、`slow_window`、`momentum_window`、`momentum_threshold`、`atr_window`、`stop_mode`、仓位/执行参数。

### 8.3 `breakout_atr`（Donchian/海龟风格）

信号：前一窗口最高/最低突破入场，较短窗口反向突破退出；ATR 距离决定止损和规模。

启用参数：公共参数 + `entry_window`、`exit_window`、`donchian_include_current=false`、`atr_window`、`atr_stop_multiplier`、`flatten_before_close_minutes`、仓位/执行参数。

### 8.4 `bollinger_mean_reversion`（布林带均值回归）

信号：价格触及外轨后，在中轨/止盈阈值回归；需要波动率过滤和最大持仓时间；默认只在低波动、流动性足够且无趋势过滤冲突时启用。

启用参数：公共参数 + `bollinger_window`、`bollinger_stddev`、`atr_window`、`atr_filter_min`、`stop_mode=PRICE_PERCENT/ATR`、`max_position`、`max_daily_loss`。

### 8.5 `grid_inventory`（库存约束网格）

信号：围绕锚定价按固定 tick/百分比布置网格，成交后补单；严格受库存、名义金额、订单频率和撤单规则约束。

启用参数：公共参数 + `grid_step_ticks` 或 `grid_step_percent`（二选一）、`grid_levels`、`anchor_mode`、`max_position`、`max_notional`、`cancel_unfilled_after_seconds`、`max_orders_per_minute`。

网格策略默认禁止直接进入 Live，必须通过专门的库存、跳空、断线和撤单恢复测试。

## 9. 参数 schema 示例

```json
{
  "schema_version": "strategy-params.v1",
  "template_id": "dual_thrust_ema_atr",
  "values": {
    "symbol": "IF2406.CFFEX",
    "bar_interval": "5m",
    "lookback_window": 20,
    "k1": 0.5,
    "k2": 0.5,
    "ema_window": 30,
    "atr_window": 14,
    "atr_stop_multiplier": 2.0,
    "risk_per_trade": 0.005,
    "max_position": 5,
    "warmup_bars": 100,
    "slippage_ticks": 1.0,
    "commission_rate": 0.0003,
    "enable_short": false
  },
  "constraints": [
    "lookback_window >= 2",
    "atr_window <= warmup_bars",
    "max_position <= instrument.max_volume",
    "session_start < session_end"
  ]
}
```

`ema_window` 在 renderer 中应映射到公共的 `trend_filter_window` 或明确作为模板别名；不允许同一份 schema 同时存在两个含义相同但规则不同的字段。
