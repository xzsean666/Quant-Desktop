"""
PaperTradingEngine: vn.py compatible simulated paper trading adapter (vnpy_paperaccount).
Matches orders against live/simulated market data ticks and tracks account balances and positions.
"""
from datetime import datetime
from typing import Dict, List, Optional, Callable
try:
    from .models import (
        Direction,
        Offset,
        Status,
        OrderType,
        OrderRequest,
        CancelRequest,
        OrderData,
        TradeData,
        PositionData,
        AccountData,
        TickData,
        ContractData,
    )
except ImportError:
    from models import (
        Direction,
        Offset,
        Status,
        OrderType,
        OrderRequest,
        CancelRequest,
        OrderData,
        TradeData,
        PositionData,
        AccountData,
        TickData,
        ContractData,
    )


class PaperTradingEngine:
    def __init__(self,
                 on_order: Optional[Callable[[OrderData], None]] = None,
                 on_trade: Optional[Callable[[TradeData], None]] = None,
                 on_position: Optional[Callable[[PositionData], None]] = None,
                 on_account: Optional[Callable[[AccountData], None]] = None):
        self.on_order_callback = on_order
        self.on_trade_callback = on_trade
        self.on_position_callback = on_position
        self.on_account_callback = on_account

        self.account_id = "PAPER_ACCOUNT_01"
        self.initial_balance = 1_000_000.0
        self.balance = self.initial_balance
        self.available = self.initial_balance
        self.margin = 0.0
        self.position_pnl = 0.0
        self.close_pnl = 0.0
        self.commission_total = 0.0

        self.orders: Dict[str, OrderData] = {}
        self.trades: Dict[str, TradeData] = {}
        self.positions: Dict[str, PositionData] = {}
        self.contracts: Dict[str, ContractData] = {}
        self.ticks: Dict[str, TickData] = {}

        self.order_count = 0
        self.trade_count = 0
        self.commission_rate = 0.00003  # 0.003%

    def set_contract(self, contract: ContractData):
        self.contracts[contract.vt_symbol] = contract

    def update_tick(self, tick: TickData):
        self.ticks[tick.vt_symbol] = tick
        self._match_active_orders(tick)
        self._calculate_pnl()

    def send_order(self, req: OrderRequest) -> str:
        self.order_count += 1
        order_id = f"paper_ord_{self.order_count}_{int(datetime.now().timestamp())}"

        order = OrderData(
            symbol=req.symbol,
            exchange=req.exchange,
            order_id=order_id,
            type=req.type,
            direction=req.direction,
            offset=req.offset,
            price=req.price,
            volume=req.volume,
            traded=0.0,
            status=Status.NOTTRADED,
            datetime=datetime.now(),
            strategy_id=req.strategy_id,
            client_order_id=req.client_order_id,
            gateway_name="PAPER",
        )

        self.orders[order_id] = order
        if self.on_order_callback:
            self.on_order_callback(order)

        # Immediate match if MARKET or if tick price satisfies LIMIT
        tick = self.ticks.get(order.vt_symbol)
        if tick:
            self._try_match_order(order, tick)

        return order_id

    def cancel_order(self, req: CancelRequest) -> bool:
        order = self.orders.get(req.order_id)
        if not order:
            return False

        if order.status in [Status.NOTTRADED, Status.PARTTRADED, Status.SUBMITTING]:
            order.status = Status.CANCELLED
            if self.on_order_callback:
                self.on_order_callback(order)
            return True
        return False

    def _match_active_orders(self, tick: TickData):
        for order in list(self.orders.values()):
            if order.vt_symbol == tick.vt_symbol and order.status in [Status.NOTTRADED, Status.PARTTRADED]:
                self._try_match_order(order, tick)

    def _try_match_order(self, order: OrderData, tick: TickData):
        match_price = 0.0

        if order.type == OrderType.MARKET:
            match_price = tick.ask_price_1 if order.direction == Direction.LONG else tick.bid_price_1
            if match_price <= 0:
                match_price = tick.last_price
        elif order.type == OrderType.LIMIT:
            if order.direction == Direction.LONG:
                if tick.ask_price_1 > 0 and tick.ask_price_1 <= order.price:
                    match_price = tick.ask_price_1
                elif tick.last_price <= order.price:
                    match_price = order.price
            else:  # SHORT
                if tick.bid_price_1 > 0 and tick.bid_price_1 >= order.price:
                    match_price = tick.bid_price_1
                elif tick.last_price >= order.price:
                    match_price = order.price

        if match_price > 0:
            self._execute_trade(order, match_price, order.volume - order.traded)

    def _execute_trade(self, order: OrderData, price: float, volume: float):
        self.trade_count += 1
        trade_id = f"paper_trd_{self.trade_count}_{int(datetime.now().timestamp())}"

        contract = self.contracts.get(order.vt_symbol)
        size = contract.size if contract else 10.0
        turnover = price * volume * size
        commission = turnover * self.commission_rate

        trade = TradeData(
            symbol=order.symbol,
            exchange=order.exchange,
            order_id=order.order_id,
            trade_id=trade_id,
            direction=order.direction,
            offset=order.offset,
            price=price,
            volume=volume,
            datetime=datetime.now(),
            strategy_id=order.strategy_id,
            client_order_id=order.client_order_id,
            commission=commission,
            gateway_name="PAPER",
        )

        self.trades[trade_id] = trade
        order.traded += volume
        if order.traded >= order.volume:
            order.status = Status.ALLTRADED
        else:
            order.status = Status.PARTTRADED

        self.commission_total += commission

        if self.on_order_callback:
            self.on_order_callback(order)
        if self.on_trade_callback:
            self.on_trade_callback(trade)

        self._update_position_on_trade(trade, contract)
        self._calculate_pnl()

    def _update_position_on_trade(self, trade: TradeData, contract: Optional[ContractData]):
        pos_key = f"{trade.vt_symbol}.{trade.direction.value}"
        pos = self.positions.get(pos_key)

        if not pos:
            pos = PositionData(
                symbol=trade.symbol,
                exchange=trade.exchange,
                direction=trade.direction,
                volume=0.0,
                price=0.0,
                gateway_name="PAPER",
            )
            self.positions[pos_key] = pos

        if trade.offset == Offset.OPEN:
            new_vol = pos.volume + trade.volume
            if new_vol > 0:
                pos.price = (pos.price * pos.volume + trade.price * trade.volume) / new_vol
            pos.volume = new_vol
        else:  # CLOSE
            pos.volume = max(0.0, pos.volume - trade.volume)

        if self.on_position_callback:
            self.on_position_callback(pos)

    def _calculate_pnl(self):
        total_pos_pnl = 0.0
        margin_used = 0.0

        for pos in self.positions.values():
            if pos.volume <= 0:
                continue
            tick = self.ticks.get(pos.vt_symbol)
            contract = self.contracts.get(pos.vt_symbol)
            size = contract.size if contract else 10.0
            margin_rate = 0.1  # 10%

            current_price = tick.last_price if tick else pos.price
            if pos.direction == Direction.LONG:
                pnl = (current_price - pos.price) * pos.volume * size
            else:
                pnl = (pos.price - current_price) * pos.volume * size

            pos.pnl = round(pnl, 2)
            total_pos_pnl += pos.pnl
            margin_used += current_price * pos.volume * size * margin_rate

        self.position_pnl = total_pos_pnl
        self.margin = margin_used
        self.balance = round(self.initial_balance + self.close_pnl + self.position_pnl - self.commission_total, 2)
        self.available = max(0.0, round(self.balance - self.margin, 2))

        account = AccountData(
            account_id=self.account_id,
            balance=self.balance,
            available=self.available,
            margin=round(self.margin, 2),
            position_pnl=round(self.position_pnl, 2),
            close_pnl=round(self.close_pnl, 2),
            commission=round(self.commission_total, 2),
            currency="CNY",
            gateway_name="PAPER",
        )

        if self.on_account_callback:
            self.on_account_callback(account)

    def reset(self):
        self.balance = self.initial_balance
        self.available = self.initial_balance
        self.margin = 0.0
        self.position_pnl = 0.0
        self.close_pnl = 0.0
        self.commission_total = 0.0
        self.orders.clear()
        self.trades.clear()
        self.positions.clear()
        self._calculate_pnl()


PaperEngine = PaperTradingEngine

