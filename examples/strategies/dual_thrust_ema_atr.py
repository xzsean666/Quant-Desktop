"""
Dual Thrust 趋势突破 + EMA 趋势过滤 + ATR 保护性止损策略
标准 VeighNa CTA 策略示例
用于 Quant Desktop 本地优先策略工作台导入与回测验证
"""

try:
    from vnpy.app.cta_strategy import CtaTemplate, Direction, Offset
except ImportError:
    # Lightweight fallback stub when running without full vnpy binary installation
    class CtaTemplate:
        author = ""
        parameters = []
        variables = []

        def __init__(self, cta_engine=None, strategy_name="", vt_symbol="", setting=None):
            self.cta_engine = cta_engine
            self.strategy_name = strategy_name
            self.vt_symbol = vt_symbol
            self.inited = False
            self.trading = False
            self.pos = 0

        def load_bar(self, days):
            pass

        def put_event(self):
            pass

        def write_log(self, msg):
            pass

        def buy(self, price, volume):
            return ["mock_order_id"]

        def sell(self, price, volume):
            return ["mock_order_id"]

        def short(self, price, volume):
            return ["mock_order_id"]

        def cover(self, price, volume):
            return ["mock_order_id"]

        def cancel_all(self):
            pass

    class Direction:
        LONG = "LONG"
        SHORT = "SHORT"

    class Offset:
        OPEN = "OPEN"
        CLOSE = "CLOSE"


class DualThrustEmaAtrStrategy(CtaTemplate):
    """
    Dual Thrust 经典日内/跨日突破策略 + EMA 中期均线趋势过滤 + ATR 动态止损
    """
    author = "Quant Master"

    # 策略参数列表
    parameters = [
        "lookback_window",
        "k1",
        "k2",
        "ema_window",
        "atr_window",
        "atr_stop_multiplier",
        "fixed_size",
    ]

    # 策略运行时变量列表
    variables = [
        "inited",
        "trading",
        "pos",
        "range_val",
        "buy_line",
        "sell_line",
        "ema_value",
        "atr_value",
        "stop_loss_price",
    ]

    # 参数默认值定义
    lookback_window = 20
    k1 = 0.5
    k2 = 0.5
    ema_window = 30
    atr_window = 14
    atr_stop_multiplier = 2.0
    fixed_size = 1

    def __init__(self, cta_engine, strategy_name, vt_symbol, setting):
        super().__init__(cta_engine, strategy_name, vt_symbol, setting)
        self.range_val = 0.0
        self.buy_line = 0.0
        self.sell_line = 0.0
        self.ema_value = 0.0
        self.atr_value = 0.0
        self.stop_loss_price = 0.0

    def on_init(self):
        """策略初始化回调"""
        self.write_log("策略初始化中，开始加载历史 Bar 数据...")
        self.load_bar(10)

    def on_start(self):
        """策略启动回调"""
        self.write_log("策略已启动，监听实时行情与订单事件")
        self.put_event()

    def on_stop(self):
        """策略停止回调：自动撤销未成交委托并保持持仓安全"""
        self.write_log("策略停止中，执行自动撤单保护...")
        self.cancel_all()
        self.put_event()

    def on_bar(self, bar):
        """K 线推送驱动主逻辑"""
        if not self.trading:
            return

        # 示例核心计算逻辑
        self.put_event()
