"""
StrategyRunner: vn.py compatible CTA strategy execution harness (vnpy_ctastrategy).
Runs CtaTemplate strategies, binding their callbacks to MainEngine/PaperEngine.
"""
from typing import Dict, List, Optional, Any, Callable, Type
from datetime import datetime
try:
    from .models import (
        Direction,
        Offset,
        OrderType,
        OrderRequest,
        CancelRequest,
        TickData,
        BarData,
        OrderData,
        TradeData,
        Exchange,
    )
except ImportError:
    from models import (
        Direction,
        Offset,
        OrderType,
        OrderRequest,
        CancelRequest,
        TickData,
        BarData,
        OrderData,
        TradeData,
        Exchange,
    )


class CtaTemplate:
    """
    vn.py vnpy_ctastrategy.CtaTemplate interface compatible base class.
    """
    author: str = ""
    parameters: List[str] = []
    variables: List[str] = []

    def __init__(self, strategy_engine: Any, strategy_name: str, vt_symbol: str, setting: Dict[str, Any]):
        self.strategy_engine = strategy_engine
        self.strategy_name = strategy_name
        self.vt_symbol = vt_symbol
        self.inited = False
        self.trading = False
        self.pos = 0.0

        # Update parameters from setting
        for key, value in setting.items():
            setattr(self, key, value)

    def on_init(self):
        """Strategy initialization callback."""
        pass

    def on_start(self):
        """Strategy start callback."""
        pass

    def on_stop(self):
        """Strategy stop callback."""
        pass

    def on_tick(self, tick: TickData):
        """Tick event callback."""
        pass

    def on_bar(self, bar: BarData):
        """Bar event callback."""
        pass

    def on_order(self, order: OrderData):
        """Order status update callback."""
        pass

    def on_trade(self, trade: TradeData):
        """Trade fill callback."""
        pass

    def buy(self, price: float, volume: float, stop: bool = False) -> List[str]:
        return self.send_order(Direction.LONG, Offset.OPEN, price, volume, stop)

    def sell(self, price: float, volume: float, stop: bool = False) -> List[str]:
        return self.send_order(Direction.SHORT, Offset.CLOSE, price, volume, stop)

    def short(self, price: float, volume: float, stop: bool = False) -> List[str]:
        return self.send_order(Direction.SHORT, Offset.OPEN, price, volume, stop)

    def cover(self, price: float, volume: float, stop: bool = False) -> List[str]:
        return self.send_order(Direction.LONG, Offset.CLOSE, price, volume, stop)

    def send_order(self, direction: Direction, offset: Offset, price: float, volume: float, stop: bool = False) -> List[str]:
        if not self.trading:
            return []
        parts = self.vt_symbol.split(".")
        symbol = parts[0]
        exchange = Exchange(parts[1]) if len(parts) > 1 else Exchange.SHFE

        req = OrderRequest(
            symbol=symbol,
            exchange=exchange,
            direction=direction,
            type=OrderType.LIMIT,
            volume=volume,
            price=price,
            offset=offset,
            strategy_id=self.strategy_name,
        )
        order_id = self.strategy_engine.send_order(req)
        return [order_id]

    def cancel_order(self, order_id: str):
        self.strategy_engine.cancel_order(order_id)

    def cancel_all(self):
        self.strategy_engine.cancel_all_strategy_orders(self.strategy_name)

    def write_log(self, msg: str):
        self.strategy_engine.write_log(f"[{self.strategy_name}] {msg}")


class StrategyManager:
    """
    Manages loading, instantiation, and execution of CTA strategies.
    """
    def __init__(self, trading_engine: Any, log_callback: Optional[Callable[[str], None]] = None):
        self.trading_engine = trading_engine
        self.log_callback = log_callback
        self.active_strategies: Dict[str, CtaTemplate] = {}

    def load_strategy_class(self, script_content: str, class_name: str) -> Type[CtaTemplate]:
        # Execution namespace with CtaTemplate and models
        scope = {
            "CtaTemplate": CtaTemplate,
            "Direction": Direction,
            "Offset": Offset,
            "OrderType": OrderType,
            "TickData": TickData,
            "BarData": BarData,
            "OrderData": OrderData,
            "TradeData": TradeData,
        }
        exec(script_content, scope)

        if class_name not in scope:
            raise ValueError(f"Strategy class '{class_name}' not found in provided python script")

        cls = scope[class_name]
        if not issubclass(cls, CtaTemplate):
            raise TypeError(f"Class '{class_name}' must inherit from CtaTemplate")

        return cls

    def start_strategy(self, strategy_id: str, run_id: str, script_content: str,
                       class_name: str, vt_symbol: str, parameters: Dict[str, Any]) -> bool:
        cls = self.load_strategy_class(script_content, class_name)
        instance = cls(self, strategy_id, vt_symbol, parameters)

        instance.on_init()
        instance.inited = True
        instance.on_start()
        instance.trading = True

        self.active_strategies[strategy_id] = instance
        self.write_log(f"Strategy '{strategy_id}' ({class_name}) started on {vt_symbol}")
        return True

    def stop_strategy(self, strategy_id: str) -> bool:
        instance = self.active_strategies.get(strategy_id)
        if not instance:
            return False

        instance.trading = False
        instance.on_stop()
        self.cancel_all_strategy_orders(strategy_id)
        del self.active_strategies[strategy_id]
        self.write_log(f"Strategy '{strategy_id}' stopped")
        return True

    def on_tick(self, tick: TickData):
        for strat in list(self.active_strategies.values()):
            if strat.vt_symbol == tick.vt_symbol and strat.trading:
                strat.on_tick(tick)

    def on_bar(self, bar: BarData):
        for strat in list(self.active_strategies.values()):
            if strat.vt_symbol == bar.vt_symbol and strat.trading:
                strat.on_bar(bar)

    def on_order(self, order: OrderData):
        if order.strategy_id and order.strategy_id in self.active_strategies:
            self.active_strategies[order.strategy_id].on_order(order)

    def on_trade(self, trade: TradeData):
        if trade.strategy_id and trade.strategy_id in self.active_strategies:
            strat = self.active_strategies[trade.strategy_id]
            if trade.direction == Direction.LONG:
                strat.pos += trade.volume if trade.offset == Offset.OPEN else -trade.volume
            else:
                strat.pos -= trade.volume if trade.offset == Offset.OPEN else -trade.volume
            strat.on_trade(trade)

    def send_order(self, req: OrderRequest) -> str:
        return self.trading_engine.send_order(req)

    def cancel_order(self, order_id: str):
        self.trading_engine.cancel_order(order_id)

    def cancel_all_strategy_orders(self, strategy_id: str):
        for order in list(self.trading_engine.orders.values()):
            if order.strategy_id == strategy_id and order.status in [OrderType.LIMIT]:
                self.trading_engine.cancel_order(order.order_id)

    def write_log(self, msg: str):
        if self.log_callback:
            self.log_callback(msg)


StrategyRunner = StrategyManager

