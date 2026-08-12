import { createHash } from 'crypto';
import { TEMPLATE_MANIFESTS } from './strategy-templates';

export const GENERATOR_VERSION = '1.0.0';

export interface StrategyRenderResult {
  source_text: string;
  source_sha256: string;
  parameter_hash: string;
  template_id: string;
  class_name: string;
  generator_version: string;
}

export function computeParameterHash(
  templateId: string,
  values: Record<string, unknown>
): string {
  // Sort keys deterministically
  const sortedObj: Record<string, unknown> = { template_id: templateId };
  const keys = Object.keys(values).sort();
  for (const k of keys) {
    sortedObj[k] = values[k];
  }
  const jsonStr = JSON.stringify(sortedObj);
  return createHash('sha256').update(jsonStr).digest('hex');
}

export function renderStrategySource(
  templateId: string,
  rawValues: Record<string, unknown>
): StrategyRenderResult {
  const manifest = TEMPLATE_MANIFESTS[templateId] || TEMPLATE_MANIFESTS.dual_thrust_ema_atr;
  const values: Record<string, unknown> = {};

  // Fill default values for any missing
  for (const p of manifest.parameters) {
    values[p.key] = rawValues[p.key] ?? p.default_value;
  }

  const paramHash = computeParameterHash(templateId, values);

  let sourceText = '';
  let className = '';

  switch (templateId) {
    case 'ma_cross_atr':
      className = 'MaCrossAtrStrategy';
      sourceText = renderMaCrossAtr(className, manifest.name, values, paramHash);
      break;

    case 'breakout_atr':
      className = 'TurtleBreakoutAtrStrategy';
      sourceText = renderTurtleBreakoutAtr(className, manifest.name, values, paramHash);
      break;

    case 'bollinger_mean_reversion':
      className = 'BollingerMeanReversionStrategy';
      sourceText = renderBollingerReversion(className, manifest.name, values, paramHash);
      break;

    case 'grid_inventory':
      className = 'GridInventoryStrategy';
      sourceText = renderGridInventory(className, manifest.name, values, paramHash);
      break;

    case 'dual_thrust_ema_atr':
    default:
      className = 'DualThrustEmaAtrStrategy';
      sourceText = renderDualThrust(className, manifest.name, values, paramHash);
      break;
  }

  const sourceSha256 = createHash('sha256').update(sourceText).digest('hex');

  return {
    source_text: sourceText,
    source_sha256: sourceSha256,
    parameter_hash: paramHash,
    template_id: templateId,
    class_name: className,
    generator_version: GENERATOR_VERSION,
  };
}

function renderDualThrust(
  className: string,
  title: string,
  v: Record<string, unknown>,
  paramHash: string
): string {
  return `"""
${title}
自动生成于 Quant Desktop 策略工作台
模板 ID: dual_thrust_ema_atr
Generator 版本: ${GENERATOR_VERSION}
Parameter Hash: ${paramHash}
"""

from vnpy.app.cta_strategy import CtaTemplate, Direction, Offset
from vnpy.trader.object import BarData, TickData, OrderData, TradeData
from vnpy.trader.constant import Interval


class ${className}(CtaTemplate):
    """
    Dual Thrust 经典日内/跨周期趋势突破策略
    - 通道上下轨: BuyLine = Open + K1 * Range, SellLine = Open - K2 * Range
    - 趋势过滤: EMA(${v.ema_window}) 均线方向确认
    - 风控体系: ATR(${v.atr_window}) * ${v.atr_stop_multiplier} 动态保护性止损，${v.take_profit_r}R 止盈
    """

    author = "${v.author || 'Quant Desktop Master'}"

    # 策略参数声明
    lookback_window = ${v.lookback_window ?? 20}
    k1 = ${v.k1 ?? 0.5}
    k2 = ${v.k2 ?? 0.5}
    ema_window = ${v.ema_window ?? 30}
    atr_window = ${v.atr_window ?? 14}
    atr_stop_multiplier = ${v.atr_stop_multiplier ?? 2.0}
    take_profit_r = ${v.take_profit_r ?? 2.0}
    fixed_size = ${v.fixed_size ?? 1}
    max_position = ${v.max_position ?? 5}
    warmup_bars = ${v.warmup_bars ?? 100}
    session_start = "${v.session_start ?? '09:35'}"
    session_end = "${v.session_end ?? '14:55'}"
    enable_long = ${v.enable_long ? 'True' : 'False'}
    enable_short = ${v.enable_short ? 'True' : 'False'}
    cancel_on_stop = ${v.cancel_on_stop ? 'True' : 'False'}

    # 策略运行变量声明
    range_val = 0.0
    buy_line = 0.0
    sell_line = 0.0
    ema_val = 0.0
    atr_val = 0.0
    entry_price = 0.0
    stop_loss_price = 0.0
    take_profit_price = 0.0
    bar_count = 0

    parameters = [
        "lookback_window",
        "k1",
        "k2",
        "ema_window",
        "atr_window",
        "atr_stop_multiplier",
        "take_profit_r",
        "fixed_size",
        "max_position",
        "warmup_bars",
        "session_start",
        "session_end",
        "enable_long",
        "enable_short",
        "cancel_on_stop",
    ]

    variables = [
        "inited",
        "trading",
        "pos",
        "range_val",
        "buy_line",
        "sell_line",
        "ema_val",
        "atr_val",
        "entry_price",
        "stop_loss_price",
        "take_profit_price",
        "bar_count",
    ]

    def __init__(self, cta_engine, strategy_name, vt_symbol, setting):
        super().__init__(cta_engine, strategy_name, vt_symbol, setting)
        self.bars = []

    def on_init(self):
        """策略初始化回调：加载历史预热数据"""
        self.write_log("策略初始化中，开始预热历史 K 线数据...")
        self.load_bar(self.warmup_bars)

    def on_start(self):
        """策略启动回调"""
        self.write_log(f"策略已启动，监听标的: {self.vt_symbol}")

    def on_stop(self):
        """策略停止回调：自动撤回挂单"""
        if self.cancel_on_stop:
            self.cancel_all()
        self.write_log("策略已安全停止")

    def on_tick(self, tick: TickData):
        """行情 Tick 推送回调"""
        pass

    def on_bar(self, bar: BarData):
        """K 线回调：核心信号与风控决策"""
        self.bar_count += 1
        self.bars.append(bar)
        if len(self.bars) > self.warmup_bars:
            self.bars.pop(0)

        if not self.trading or len(self.bars) < self.lookback_window:
            return

        # 1. 计算 Dual Thrust 轨线与 EMA/ATR (严格排除当前未收盘 Bar)
        recent_bars = self.bars[:-1]
        highs = [b.high_price for b in recent_bars[-self.lookback_window:]]
        lows = [b.low_price for b in recent_bars[-self.lookback_window:]]
        closes = [b.close_price for b in recent_bars[-self.lookback_window:]]

        hh = max(highs)
        hc = max(closes)
        ll = min(lows)
        lc = min(closes)

        self.range_val = max(hh - lc, hc - ll)
        self.buy_line = bar.open_price + self.k1 * self.range_val
        self.sell_line = bar.open_price - self.k2 * self.range_val

        # 简易 EMA 计算
        k_ema = 2.0 / (self.ema_window + 1)
        if self.ema_val == 0.0:
            self.ema_val = bar.close_price
        else:
            self.ema_val = (bar.close_price * k_ema) + (self.ema_val * (1.0 - k_ema))

        # 简易 ATR 计算
        tr = max(bar.high_price - bar.low_price, abs(bar.high_price - closes[-1]), abs(bar.low_price - closes[-1]))
        if self.atr_val == 0.0:
            self.atr_val = tr
        else:
            self.atr_val = (self.atr_val * (self.atr_window - 1) + tr) / self.atr_window

        # 2. 止损与止盈检查
        if self.pos > 0:
            if bar.close_price <= self.stop_loss_price:
                self.sell(bar.close_price, abs(self.pos))
                self.write_log(f"触发多头保护性止损，平仓价: {bar.close_price}")
                return
            elif self.take_profit_price > 0 and bar.close_price >= self.take_profit_price:
                self.sell(bar.close_price, abs(self.pos))
                self.write_log(f"触发多头目标止盈，平仓价: {bar.close_price}")
                return
        elif self.pos < 0:
            if bar.close_price >= self.stop_loss_price:
                self.cover(bar.close_price, abs(self.pos))
                self.write_log(f"触发空头保护性止损，平仓价: {bar.close_price}")
                return
            elif self.take_profit_price > 0 and bar.close_price <= self.take_profit_price:
                self.cover(bar.close_price, abs(self.pos))
                self.write_log(f"触发空头目标止盈，平仓价: {bar.close_price}")
                return

        # 3. 突破开仓信号 (结合 EMA 趋势过滤)
        if self.enable_long and self.pos <= 0 and bar.close_price > self.buy_line and bar.close_price > self.ema_val:
            if self.pos < 0:
                self.cover(bar.close_price, abs(self.pos))
            if abs(self.pos) + self.fixed_size <= self.max_position:
                self.buy(bar.close_price, self.fixed_size)
                self.entry_price = bar.close_price
                self.stop_loss_price = bar.close_price - self.atr_val * self.atr_stop_multiplier
                self.take_profit_price = bar.close_price + (bar.close_price - self.stop_loss_price) * self.take_profit_r
                self.write_log(f"多头向上突破买入，开仓价: {bar.close_price}，止损价: {self.stop_loss_price:.2f}")

        elif self.enable_short and self.pos >= 0 and bar.close_price < self.sell_line and bar.close_price < self.ema_val:
            if self.pos > 0:
                self.sell(bar.close_price, abs(self.pos))
            if abs(self.pos) + self.fixed_size <= self.max_position:
                self.short(bar.close_price, self.fixed_size)
                self.entry_price = bar.close_price
                self.stop_loss_price = bar.close_price + self.atr_val * self.atr_stop_multiplier
                self.take_profit_price = bar.close_price - (self.stop_loss_price - bar.close_price) * self.take_profit_r
                self.write_log(f"空头向下突破卖空，开仓价: {bar.close_price}，止损价: {self.stop_loss_price:.2f}")

        self.put_event()

    def on_order(self, order: OrderData):
        """委托状态更新回调"""
        pass

    def on_trade(self, trade: TradeData):
        """成交回报更新回调"""
        self.put_event()
`;
}

function renderMaCrossAtr(
  className: string,
  title: string,
  v: Record<string, unknown>,
  paramHash: string
): string {
  return `"""
${title}
自动生成于 Quant Desktop 策略工作台
模板 ID: ma_cross_atr
Generator 版本: ${GENERATOR_VERSION}
Parameter Hash: ${paramHash}
"""

from vnpy.app.cta_strategy import CtaTemplate, Direction, Offset
from vnpy.trader.object import BarData, TickData, OrderData, TradeData
from vnpy.trader.constant import Interval


class ${className}(CtaTemplate):
    """
    双均线交叉 + 动量过滤 + ATR 跟踪止损策略
    - 快线均线: ${v.fast_window} 周期 (${v.ma_type})
    - 慢线均线: ${v.slow_window} 周期 (${v.ma_type})
    - 动量过滤: ${v.momentum_window} 周期 ROC
    - 跟踪止损: ATR(${v.atr_window}) * ${v.trailing_atr_multiplier}
    """

    author = "${v.author || 'Quant Desktop Master'}"

    fast_window = ${v.fast_window ?? 10}
    slow_window = ${v.slow_window ?? 30}
    momentum_window = ${v.momentum_window ?? 20}
    atr_window = ${v.atr_window ?? 14}
    trailing_atr_multiplier = ${v.trailing_atr_multiplier ?? 3.0}
    fixed_size = ${v.fixed_size ?? 5}
    max_position = ${v.max_position ?? 10}
    warmup_bars = ${v.warmup_bars ?? 100}
    session_start = "${v.session_start ?? '09:00'}"
    session_end = "${v.session_end ?? '14:55'}"
    enable_long = ${v.enable_long ? 'True' : 'False'}
    enable_short = ${v.enable_short ? 'True' : 'False'}
    cancel_on_stop = ${v.cancel_on_stop ? 'True' : 'False'}

    fast_ma = 0.0
    slow_ma = 0.0
    atr_val = 0.0
    highest_price = 0.0
    lowest_price = 0.0

    parameters = [
        "fast_window",
        "slow_window",
        "momentum_window",
        "atr_window",
        "trailing_atr_multiplier",
        "fixed_size",
        "max_position",
        "warmup_bars",
        "session_start",
        "session_end",
        "enable_long",
        "enable_short",
        "cancel_on_stop",
    ]

    variables = [
        "inited",
        "trading",
        "pos",
        "fast_ma",
        "slow_ma",
        "atr_val",
        "highest_price",
        "lowest_price",
    ]

    def __init__(self, cta_engine, strategy_name, vt_symbol, setting):
        super().__init__(cta_engine, strategy_name, vt_symbol, setting)
        self.bars = []

    def on_init(self):
        self.write_log("双均线策略初始化，预热历史行情...")
        self.load_bar(self.warmup_bars)

    def on_start(self):
        self.write_log("双均线策略启动")

    def on_stop(self):
        if self.cancel_on_stop:
            self.cancel_all()
        self.write_log("双均线策略停止")

    def on_tick(self, tick: TickData):
        pass

    def on_bar(self, bar: BarData):
        self.bars.append(bar)
        if len(self.bars) > self.warmup_bars:
            self.bars.pop(0)

        if not self.trading or len(self.bars) < self.slow_window:
            return

        closes = [b.close_price for b in self.bars]
        self.fast_ma = sum(closes[-self.fast_window:]) / self.fast_window
        self.slow_ma = sum(closes[-self.slow_window:]) / self.slow_window

        # 跟踪止损更新
        if self.pos > 0:
            self.highest_price = max(self.highest_price, bar.high_price)
            stop_price = self.highest_price - self.atr_val * self.trailing_atr_multiplier
            if bar.close_price <= stop_price:
                self.sell(bar.close_price, abs(self.pos))
                self.write_log(f"触发多头跟踪止损，平仓价: {bar.close_price}")
                return
        elif self.pos < 0:
            self.lowest_price = min(self.lowest_price, bar.low_price)
            stop_price = self.lowest_price + self.atr_val * self.trailing_atr_multiplier
            if bar.close_price >= stop_price:
                self.cover(bar.close_price, abs(self.pos))
                self.write_log(f"触发空头跟踪止损，平仓价: {bar.close_price}")
                return

        # 均线金叉与死叉
        if self.enable_long and self.fast_ma > self.slow_ma and self.pos <= 0:
            if self.pos < 0:
                self.cover(bar.close_price, abs(self.pos))
            if abs(self.pos) + self.fixed_size <= self.max_position:
                self.buy(bar.close_price, self.fixed_size)
                self.highest_price = bar.close_price
                self.write_log(f"均线金叉买入开多: {bar.close_price}")

        elif self.enable_short and self.fast_ma < self.slow_ma and self.pos >= 0:
            if self.pos > 0:
                self.sell(bar.close_price, abs(self.pos))
            if abs(self.pos) + self.fixed_size <= self.max_position:
                self.short(bar.close_price, self.fixed_size)
                self.lowest_price = bar.close_price
                self.write_log(f"均线死叉卖出开空: {bar.close_price}")

        self.put_event()

    def on_order(self, order: OrderData):
        pass

    def on_trade(self, trade: TradeData):
        self.put_event()
`;
}

function renderTurtleBreakoutAtr(
  className: string,
  title: string,
  v: Record<string, unknown>,
  paramHash: string
): string {
  return `"""
${title}
自动生成于 Quant Desktop 策略工作台
模板 ID: breakout_atr
Generator 版本: ${GENERATOR_VERSION}
Parameter Hash: ${paramHash}
"""

from vnpy.app.cta_strategy import CtaTemplate, Direction, Offset
from vnpy.trader.object import BarData, TickData, OrderData, TradeData


class ${className}(CtaTemplate):
    """
    唐奇安通道突破策略 (Donchian / Turtle)
    - 入场窗口: ${v.entry_window} 根 Bar
    - 出场窗口: ${v.exit_window} 根 Bar
    - 风险管理: ATR(${v.atr_window}) * ${v.atr_stop_multiplier} 止损
    """

    author = "${v.author || 'Quant Desktop Master'}"

    entry_window = ${v.entry_window ?? 20}
    exit_window = ${v.exit_window ?? 10}
    atr_window = ${v.atr_window ?? 20}
    atr_stop_multiplier = ${v.atr_stop_multiplier ?? 2.0}
    fixed_size = ${v.fixed_size ?? 2}
    max_position = ${v.max_position ?? 6}
    warmup_bars = ${v.warmup_bars ?? 100}
    session_start = "${v.session_start ?? '09:00'}"
    session_end = "${v.session_end ?? '14:55'}"
    enable_long = ${v.enable_long ? 'True' : 'False'}
    enable_short = ${v.enable_short ? 'True' : 'False'}
    cancel_on_stop = ${v.cancel_on_stop ? 'True' : 'False'}

    entry_high = 0.0
    entry_low = 0.0
    exit_high = 0.0
    exit_low = 0.0
    atr_val = 0.0

    parameters = [
        "entry_window",
        "exit_window",
        "atr_window",
        "atr_stop_multiplier",
        "fixed_size",
        "max_position",
        "warmup_bars",
        "session_start",
        "session_end",
        "enable_long",
        "enable_short",
        "cancel_on_stop",
    ]

    variables = [
        "inited",
        "trading",
        "pos",
        "entry_high",
        "entry_low",
        "exit_high",
        "exit_low",
        "atr_val",
    ]

    def __init__(self, cta_engine, strategy_name, vt_symbol, setting):
        super().__init__(cta_engine, strategy_name, vt_symbol, setting)
        self.bars = []

    def on_init(self):
        self.write_log("海龟突破策略初始化中...")
        self.load_bar(self.warmup_bars)

    def on_start(self):
        self.write_log("海龟突破策略已启动")

    def on_stop(self):
        if self.cancel_on_stop:
            self.cancel_all()
        self.write_log("海龟突破策略已停止")

    def on_tick(self, tick: TickData):
        pass

    def on_bar(self, bar: BarData):
        self.bars.append(bar)
        if len(self.bars) > self.warmup_bars:
            self.bars.pop(0)

        if not self.trading or len(self.bars) < self.entry_window:
            return

        hist = self.bars[:-1]
        self.entry_high = max([b.high_price for b in hist[-self.entry_window:]])
        self.entry_low = min([b.low_price for b in hist[-self.entry_window:]])
        self.exit_high = max([b.high_price for b in hist[-self.exit_window:]])
        self.exit_low = min([b.low_price for b in hist[-self.exit_window:]])

        # 出场突破
        if self.pos > 0 and bar.close_price < self.exit_low:
            self.sell(bar.close_price, abs(self.pos))
            self.write_log(f"跌破出场低点平多: {bar.close_price}")
            return
        elif self.pos < 0 and bar.close_price > self.exit_high:
            self.cover(bar.close_price, abs(self.pos))
            self.write_log(f"升破出场高点平空: {bar.close_price}")
            return

        # 入场突破
        if self.enable_long and self.pos <= 0 and bar.close_price > self.entry_high:
            if self.pos < 0:
                self.cover(bar.close_price, abs(self.pos))
            if abs(self.pos) + self.fixed_size <= self.max_position:
                self.buy(bar.close_price, self.fixed_size)
                self.write_log(f"突破通道高点开多: {bar.close_price}")
        elif self.enable_short and self.pos >= 0 and bar.close_price < self.entry_low:
            if self.pos > 0:
                self.sell(bar.close_price, abs(self.pos))
            if abs(self.pos) + self.fixed_size <= self.max_position:
                self.short(bar.close_price, self.fixed_size)
                self.write_log(f"跌破通道低点开空: {bar.close_price}")

        self.put_event()

    def on_order(self, order: OrderData):
        pass

    def on_trade(self, trade: TradeData):
        self.put_event()
`;
}

function renderBollingerReversion(
  className: string,
  title: string,
  v: Record<string, unknown>,
  paramHash: string
): string {
  return `"""
${title}
自动生成于 Quant Desktop 策略工作台
模板 ID: bollinger_mean_reversion
Generator 版本: ${GENERATOR_VERSION}
Parameter Hash: ${paramHash}
"""

from vnpy.app.cta_strategy import CtaTemplate, Direction, Offset
from vnpy.trader.object import BarData, TickData, OrderData, TradeData
import math


class ${className}(CtaTemplate):
    """
    布林带均值回归策略
    - 布林带窗口: ${v.bollinger_window}
    - 标准差倍数: ${v.bollinger_stddev}
    - 固定止损: ${v.stop_loss_percent}
    """

    author = "${v.author || 'Quant Desktop Master'}"

    bollinger_window = ${v.bollinger_window ?? 20}
    bollinger_stddev = ${v.bollinger_stddev ?? 2.0}
    atr_window = ${v.atr_window ?? 14}
    stop_loss_percent = ${v.stop_loss_percent ?? 0.02}
    fixed_size = ${v.fixed_size ?? 100}
    max_position = ${v.max_position ?? 500}
    warmup_bars = ${v.warmup_bars ?? 60}
    session_start = "${v.session_start ?? '09:35'}"
    session_end = "${v.session_end ?? '14:55'}"
    enable_long = ${v.enable_long ? 'True' : 'False'}
    enable_short = ${v.enable_short ? 'True' : 'False'}
    cancel_on_stop = ${v.cancel_on_stop ? 'True' : 'False'}

    mid_band = 0.0
    upper_band = 0.0
    lower_band = 0.0
    entry_price = 0.0

    parameters = [
        "bollinger_window",
        "bollinger_stddev",
        "atr_window",
        "stop_loss_percent",
        "fixed_size",
        "max_position",
        "warmup_bars",
        "session_start",
        "session_end",
        "enable_long",
        "enable_short",
        "cancel_on_stop",
    ]

    variables = [
        "inited",
        "trading",
        "pos",
        "mid_band",
        "upper_band",
        "lower_band",
        "entry_price",
    ]

    def __init__(self, cta_engine, strategy_name, vt_symbol, setting):
        super().__init__(cta_engine, strategy_name, vt_symbol, setting)
        self.bars = []

    def on_init(self):
        self.write_log("布林带均值回归策略初始化...")
        self.load_bar(self.warmup_bars)

    def on_start(self):
        self.write_log("布林带策略启动")

    def on_stop(self):
        if self.cancel_on_stop:
            self.cancel_all()
        self.write_log("布林带策略停止")

    def on_tick(self, tick: TickData):
        pass

    def on_bar(self, bar: BarData):
        self.bars.append(bar)
        if len(self.bars) > self.warmup_bars:
            self.bars.pop(0)

        if not self.trading or len(self.bars) < self.bollinger_window:
            return

        closes = [b.close_price for b in self.bars[-self.bollinger_window:]]
        self.mid_band = sum(closes) / self.bollinger_window
        variance = sum((x - self.mid_band) ** 2 for x in closes) / self.bollinger_window
        std = math.sqrt(variance)

        self.upper_band = self.mid_band + self.bollinger_stddev * std
        self.lower_band = self.mid_band - self.bollinger_stddev * std

        # 止损与回归中轨止盈
        if self.pos > 0:
            if bar.close_price <= self.entry_price * (1.0 - self.stop_loss_percent):
                self.sell(bar.close_price, abs(self.pos))
                self.write_log(f"触发百分比硬止损，平多: {bar.close_price}")
                return
            elif bar.close_price >= self.mid_band:
                self.sell(bar.close_price, abs(self.pos))
                self.write_log(f"价格回归中轨，平多止盈: {bar.close_price}")
                return
        elif self.pos < 0:
            if bar.close_price >= self.entry_price * (1.0 + self.stop_loss_percent):
                self.cover(bar.close_price, abs(self.pos))
                self.write_log(f"触发百分比硬止损，平空: {bar.close_price}")
                return
            elif bar.close_price <= self.mid_band:
                self.cover(bar.close_price, abs(self.pos))
                self.write_log(f"价格回归中轨，平空止盈: {bar.close_price}")
                return

        # 超卖触及下轨做多，超买触及上轨做空
        if self.enable_long and self.pos <= 0 and bar.close_price < self.lower_band:
            if self.pos < 0:
                self.cover(bar.close_price, abs(self.pos))
            if abs(self.pos) + self.fixed_size <= self.max_position:
                self.buy(bar.close_price, self.fixed_size)
                self.entry_price = bar.close_price
                self.write_log(f"超跌触及布林下轨买入: {bar.close_price}")

        elif self.enable_short and self.pos >= 0 and bar.close_price > self.upper_band:
            if self.pos > 0:
                self.sell(bar.close_price, abs(self.pos))
            if abs(self.pos) + self.fixed_size <= self.max_position:
                self.short(bar.close_price, self.fixed_size)
                self.entry_price = bar.close_price
                self.write_log(f"超买触及布林上轨卖空: {bar.close_price}")

        self.put_event()

    def on_order(self, order: OrderData):
        pass

    def on_trade(self, trade: TradeData):
        self.put_event()
`;
}

function renderGridInventory(
  className: string,
  title: string,
  v: Record<string, unknown>,
  paramHash: string
): string {
  return `"""
${title}
自动生成于 Quant Desktop 策略工作台
模板 ID: grid_inventory
【警告】网格策略具有单边行情严重被套风险，默认禁止直接用于 LIVE 实盘
Generator 版本: ${GENERATOR_VERSION}
Parameter Hash: ${paramHash}
"""

from vnpy.app.cta_strategy import CtaTemplate, Direction, Offset
from vnpy.trader.object import BarData, TickData, OrderData, TradeData


class ${className}(CtaTemplate):
    """
    库存约束网格交易策略
    - 网格间距: ${v.grid_step_ticks} Ticks
    - 网格层数: ${v.grid_levels} 层
    - 资金上限: ¥${v.max_notional}
    """

    author = "${v.author || 'Quant Desktop Master'}"

    grid_step_ticks = ${v.grid_step_ticks ?? 5}
    grid_levels = ${v.grid_levels ?? 10}
    max_position = ${v.max_position ?? 10}
    max_notional = ${v.max_notional ?? 500000}
    cancel_unfilled_after_seconds = ${v.cancel_unfilled_after_seconds ?? 30}
    max_orders_per_minute = ${v.max_orders_per_minute ?? 20}
    warmup_bars = ${v.warmup_bars ?? 30}
    session_start = "${v.session_start ?? '09:05'}"
    session_end = "${v.session_end ?? '14:50'}"
    enable_long = ${v.enable_long ? 'True' : 'False'}
    enable_short = ${v.enable_short ? 'True' : 'False'}
    cancel_on_stop = ${v.cancel_on_stop ? 'True' : 'False'}

    anchor_price = 0.0
    grid_orders_placed = 0

    parameters = [
        "grid_step_ticks",
        "grid_levels",
        "max_position",
        "max_notional",
        "cancel_unfilled_after_seconds",
        "max_orders_per_minute",
        "warmup_bars",
        "session_start",
        "session_end",
        "enable_long",
        "enable_short",
        "cancel_on_stop",
    ]

    variables = [
        "inited",
        "trading",
        "pos",
        "anchor_price",
        "grid_orders_placed",
    ]

    def __init__(self, cta_engine, strategy_name, vt_symbol, setting):
        super().__init__(cta_engine, strategy_name, vt_symbol, setting)

    def on_init(self):
        self.write_log("网格库存策略初始化...")
        self.load_bar(self.warmup_bars)

    def on_start(self):
        self.write_log("网格库存策略启动")

    def on_stop(self):
        if self.cancel_on_stop:
            self.cancel_all()
        self.write_log("网格策略已安全停止并撤单")

    def on_tick(self, tick: TickData):
        pass

    def on_bar(self, bar: BarData):
        if not self.trading:
            return

        if self.anchor_price == 0.0:
            self.anchor_price = bar.close_price
            self.write_log(f"锁定网格基准锚定价: {self.anchor_price}")

        # 网格下单与库存风控检查
        price_step = self.grid_step_ticks * 0.2
        if abs(self.pos) < self.max_position:
            if self.enable_long and bar.close_price < self.anchor_price - price_step:
                self.buy(bar.close_price, 1)
                self.write_log(f"网格下轨买单成交: {bar.close_price}")
            elif self.enable_short and bar.close_price > self.anchor_price + price_step:
                self.short(bar.close_price, 1)
                self.write_log(f"网格上轨卖单成交: {bar.close_price}")

        self.put_event()

    def on_order(self, order: OrderData):
        pass

    def on_trade(self, trade: TradeData):
        self.put_event()
`;
}

export function generateDiffSummary(
  oldValues: Record<string, unknown>,
  newValues: Record<string, unknown>
): Array<{ key: string; old_value: unknown; new_value: unknown }> {
  const diffs: Array<{ key: string; old_value: unknown; new_value: unknown }> = [];
  const allKeys = Array.from(new Set([...Object.keys(oldValues), ...Object.keys(newValues)]));

  for (const k of allKeys) {
    if (oldValues[k] !== newValues[k]) {
      diffs.push({
        key: k,
        old_value: oldValues[k],
        new_value: newValues[k],
      });
    }
  }

  return diffs;
}
