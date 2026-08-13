"""
vn.py compatible data models, enums and event types for Quant Desktop.
"""
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional, Any


class Direction(str, Enum):
    LONG = "LONG"
    SHORT = "SHORT"
    NET = "NET"


class Offset(str, Enum):
    NONE = "NONE"
    OPEN = "OPEN"
    CLOSE = "CLOSE"
    CLOSETODAY = "CLOSETODAY"
    CLOSEYESTERDAY = "CLOSEYESTERDAY"


class Status(str, Enum):
    SUBMITTING = "SUBMITTING"
    NOTTRADED = "NOTTRADED"
    PARTTRADED = "PARTTRADED"
    ALLTRADED = "ALLTRADED"
    CANCELLED = "CANCELLED"
    REJECTED = "REJECTED"


class OrderType(str, Enum):
    LIMIT = "LIMIT"
    MARKET = "MARKET"
    STOP = "STOP"
    FAK = "FAK"
    FOK = "FOK"


class Interval(str, Enum):
    MINUTE = "1m"
    MINUTE_5 = "5m"
    MINUTE_15 = "15m"
    HOUR = "1h"
    DAILY = "1d"
    TICK = "tick"


class Exchange(str, Enum):
    CFFEX = "CFFEX"
    SHFE = "SHFE"
    CZCE = "CZCE"
    DCE = "DCE"
    INE = "INE"
    GFEX = "GFEX"
    SSE = "SSE"
    SZSE = "SZSE"
    BSE = "BSE"
    HKEX = "HKEX"
    CME = "CME"
    CBOT = "CBOT"
    NYMEX = "NYMEX"
    COMEX = "COMEX"
    EUREX = "EUREX"
    ICE = "ICE"
    LOCAL = "LOCAL"


@dataclass
class ContractData:
    symbol: str
    exchange: Exchange
    name: str
    product_type: str = "FUTURE"
    size: float = 10.0
    price_tick: float = 0.2
    min_volume: float = 1.0
    max_volume: float = 1000.0
    gateway_name: str = "FIXTURE"

    @property
    def vt_symbol(self) -> str:
        return f"{self.symbol}.{self.exchange.value}"


@dataclass
class DepthLevel:
    price: float
    volume: float


@dataclass
class TickData:
    symbol: str
    exchange: Exchange
    datetime: datetime
    name: str = ""
    volume: float = 0.0
    turnover: float = 0.0
    open_interest: float = 0.0
    last_price: float = 0.0
    last_volume: float = 0.0
    limit_up: float = 0.0
    limit_down: float = 0.0
    open_price: float = 0.0
    high_price: float = 0.0
    low_price: float = 0.0
    pre_close: float = 0.0
    bid_price_1: float = 0.0
    bid_volume_1: float = 0.0
    ask_price_1: float = 0.0
    ask_volume_1: float = 0.0
    bid_depth: List[DepthLevel] = field(default_factory=list)
    ask_depth: List[DepthLevel] = field(default_factory=list)
    gateway_name: str = "FIXTURE"

    @property
    def vt_symbol(self) -> str:
        return f"{self.symbol}.{self.exchange.value}"


@dataclass
class BarData:
    symbol: str
    exchange: Exchange
    datetime: datetime
    interval: Interval = Interval.MINUTE
    volume: float = 0.0
    turnover: float = 0.0
    open_interest: float = 0.0
    open_price: float = 0.0
    high_price: float = 0.0
    low_price: float = 0.0
    close_price: float = 0.0
    gateway_name: str = "FIXTURE"

    @property
    def vt_symbol(self) -> str:
        return f"{self.symbol}.{self.exchange.value}"


@dataclass
class OrderRequest:
    symbol: str
    exchange: Exchange
    direction: Direction
    type: OrderType
    volume: float
    price: float = 0.0
    offset: Offset = Offset.OPEN
    strategy_id: Optional[str] = None
    client_order_id: Optional[str] = None


@dataclass
class CancelRequest:
    order_id: str
    symbol: str
    exchange: Exchange


@dataclass
class OrderData:
    symbol: str
    exchange: Exchange
    order_id: str
    type: OrderType
    direction: Direction
    offset: Offset
    price: float
    volume: float
    traded: float = 0.0
    status: Status = Status.SUBMITTING
    datetime: datetime = field(default_factory=datetime.now)
    strategy_id: Optional[str] = None
    client_order_id: Optional[str] = None
    gateway_name: str = "FIXTURE"

    @property
    def vt_symbol(self) -> str:
        return f"{self.symbol}.{self.exchange.value}"

    @property
    def vt_orderid(self) -> str:
        return f"{self.gateway_name}.{self.order_id}"


@dataclass
class TradeData:
    symbol: str
    exchange: Exchange
    order_id: str
    trade_id: str
    direction: Direction
    offset: Offset
    price: float
    volume: float
    datetime: datetime = field(default_factory=datetime.now)
    strategy_id: Optional[str] = None
    client_order_id: Optional[str] = None
    commission: float = 0.0
    gateway_name: str = "FIXTURE"

    @property
    def vt_symbol(self) -> str:
        return f"{self.symbol}.{self.exchange.value}"

    @property
    def vt_tradeid(self) -> str:
        return f"{self.gateway_name}.{self.trade_id}"


@dataclass
class PositionData:
    symbol: str
    exchange: Exchange
    direction: Direction
    volume: float = 0.0
    frozen: float = 0.0
    price: float = 0.0
    pnl: float = 0.0
    yd_volume: float = 0.0
    gateway_name: str = "FIXTURE"

    @property
    def vt_symbol(self) -> str:
        return f"{self.symbol}.{self.exchange.value}"

    @property
    def vt_positionid(self) -> str:
        return f"{self.gateway_name}.{self.vt_symbol}.{self.direction.value}"


@dataclass
class AccountData:
    account_id: str
    balance: float = 0.0
    frozen: float = 0.0
    available: float = 0.0
    margin: float = 0.0
    position_pnl: float = 0.0
    close_pnl: float = 0.0
    commission: float = 0.0
    currency: str = "CNY"
    gateway_name: str = "FIXTURE"

    @property
    def vt_accountid(self) -> str:
        return f"{self.gateway_name}.{self.account_id}"
