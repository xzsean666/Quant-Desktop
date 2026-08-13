"""
LocalFixtureGateway: vn.py compatible deterministic local market fixture gateway.
Provides offline Tick, Bar, and Contract events without touching any network.
"""
import math
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Callable
try:
    from .models import (
        ContractData,
        TickData,
        BarData,
        DepthLevel,
        Exchange,
        Interval,
    )
except ImportError:
    from models import (
        ContractData,
        TickData,
        BarData,
        DepthLevel,
        Exchange,
        Interval,
    )


class SeededRNG:
    def __init__(self, seed: int = 1337):
        self.state = seed & 0xFFFFFFFF

    def next_float(self) -> float:
        # 32-bit Mulberry PRNG
        self.state = (self.state + 0x6D2B79F5) & 0xFFFFFFFF
        t = math.imul_poly(self.state ^ (self.state >> 15), 1 | self.state)
        t = (t + math.imul_poly(t ^ (t >> 7), 61 | t)) ^ t
        return ((t ^ (t >> 14)) >> 0) / 4294967296.0

# Helper fallback for Python < 3.12 without math.imul
def _imul(a: int, b: int) -> int:
    return ((a * b) & 0xFFFFFFFF)

class Mulberry32:
    def __init__(self, seed: int = 42):
        self._s = seed & 0xFFFFFFFF

    def random(self) -> float:
        self._s = (self._s + 0x6D2B79F5) & 0xFFFFFFFF
        t = self._s
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t = (t ^ (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF))) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296.0


class LocalFixtureGateway:
    """
    Simulates a vn.py BaseGateway market data provider using local deterministic fixtures.
    """
    def __init__(self, on_tick: Optional[Callable[[TickData], None]] = None,
                 on_contract: Optional[Callable[[ContractData], None]] = None):
        self.gateway_name = "LOCAL_FIXTURE"
        self.on_tick_callback = on_tick
        self.on_contract_callback = on_contract
        self.contracts: Dict[str, ContractData] = {}
        self.last_prices: Dict[str, float] = {}
        self.rng = Mulberry32(12345)
        self.is_connected = False
        self._init_default_contracts()

    def _init_default_contracts(self):
        default_instruments = [
            ContractData(symbol="IF2412", exchange=Exchange.CFFEX, name="沪深300指数期货", size=300.0, price_tick=0.2),
            ContractData(symbol="IH2412", exchange=Exchange.CFFEX, name="上证50指数期货", size=300.0, price_tick=0.2),
            ContractData(symbol="IC2412", exchange=Exchange.CFFEX, name="中证500指数期货", size=200.0, price_tick=0.2),
            ContractData(symbol="IM2412", exchange=Exchange.CFFEX, name="中证1000指数期货", size=200.0, price_tick=0.2),
            ContractData(symbol="TL2412", exchange=Exchange.CFFEX, name="30年期国债期货", size=10000.0, price_tick=0.01),
            ContractData(symbol="rb2501", exchange=Exchange.SHFE, name="螺纹钢期货", size=10.0, price_tick=1.0),
            ContractData(symbol="cu2501", exchange=Exchange.SHFE, name="阴极铜期货", size=5.0, price_tick=10.0),
            ContractData(symbol="au2412", exchange=Exchange.SHFE, name="黄金期货", size=1000.0, price_tick=0.02),
            ContractData(symbol="sc2501", exchange=Exchange.INE, name="原油期货", size=1000.0, price_tick=0.1),
            ContractData(symbol="m2501", exchange=Exchange.DCE, name="豆粕期货", size=10.0, price_tick=1.0),
            ContractData(symbol="i2501", exchange=Exchange.DCE, name="铁矿石期货", size=100.0, price_tick=0.5),
            ContractData(symbol="MA501", exchange=Exchange.CZCE, name="甲醇期货", size=10.0, price_tick=1.0),
            ContractData(symbol="lc2501", exchange=Exchange.GFEX, name="碳酸锂期货", size=1.0, price_tick=50.0),
            ContractData(symbol="600519", exchange=Exchange.SSE, name="贵州茅台", product_type="STOCK", size=1.0, price_tick=0.01),
            ContractData(symbol="300750", exchange=Exchange.SZSE, name="宁德时代", product_type="STOCK", size=1.0, price_tick=0.01),
            ContractData(symbol="00700", exchange=Exchange.HKEX, name="腾讯控股", product_type="STOCK", size=100.0, price_tick=0.2),
        ]
        base_prices = {
            "IF2412.CFFEX": 3950.0,
            "IH2412.CFFEX": 2720.0,
            "IC2412.CFFEX": 5800.0,
            "IM2412.CFFEX": 6100.0,
            "TL2412.CFFEX": 109.50,
            "rb2501.SHFE": 3320.0,
            "cu2501.SHFE": 74500.0,
            "au2412.SHFE": 598.50,
            "sc2501.INE": 528.0,
            "m2501.DCE": 3050.0,
            "i2501.DCE": 765.0,
            "MA501.CZCE": 2480.0,
            "lc2501.GFEX": 76500.0,
            "600519.SSE": 1420.0,
            "300750.SZSE": 260.0,
            "00700.HKEX": 410.0,
        }

        for contract in default_instruments:
            self.contracts[contract.vt_symbol] = contract
            self.last_prices[contract.vt_symbol] = base_prices.get(contract.vt_symbol, 100.0)

    def connect(self):
        self.is_connected = True
        if self.on_contract_callback:
            for contract in self.contracts.values():
                self.on_contract_callback(contract)

    def disconnect(self):
        self.is_connected = False

    def generate_tick(self, vt_symbol: str, timestamp: Optional[datetime] = None) -> Optional[TickData]:
        contract = self.contracts.get(vt_symbol)
        if not contract:
            return None

        now = timestamp or datetime.now()
        base_price = self.last_prices.get(vt_symbol, 100.0)
        tick_step = contract.price_tick

        # Random delta: -2 to +2 ticks
        delta_ticks = int(math.floor(self.rng.random() * 5)) - 2
        new_price = round(base_price + delta_ticks * tick_step, 4)
        if new_price <= 0:
            new_price = base_price

        self.last_prices[vt_symbol] = new_price

        bid1 = round(new_price - tick_step, 4)
        ask1 = round(new_price + tick_step, 4)

        bid_depth = [
            DepthLevel(price=round(bid1 - i * tick_step, 4), volume=int(5 + self.rng.random() * 20))
            for i in range(5)
        ]
        ask_depth = [
            DepthLevel(price=round(ask1 + i * tick_step, 4), volume=int(5 + self.rng.random() * 20))
            for i in range(5)
        ]

        tick = TickData(
            symbol=contract.symbol,
            exchange=contract.exchange,
            datetime=now,
            name=contract.name,
            volume=round(100 + self.rng.random() * 50, 0),
            turnover=round(new_price * 100, 2),
            open_interest=round(50000 + self.rng.random() * 1000, 0),
            last_price=new_price,
            open_price=base_price,
            high_price=max(base_price, new_price),
            low_price=min(base_price, new_price),
            bid_price_1=bid1,
            bid_volume_1=bid_depth[0].volume,
            ask_price_1=ask1,
            ask_volume_1=ask_depth[0].volume,
            bid_depth=bid_depth,
            ask_depth=ask_depth,
            gateway_name=self.gateway_name,
        )

        if self.on_tick_callback:
            self.on_tick_callback(tick)

        return tick

    def generate_historical_bars(self, vt_symbol: str, count: int = 50,
                                 interval: Interval = Interval.MINUTE) -> List[BarData]:
        contract = self.contracts.get(vt_symbol)
        if not contract:
            return []

        bars: List[BarData] = []
        base_price = self.last_prices.get(vt_symbol, 100.0)
        curr_price = base_price * 0.95
        now = datetime.now()

        for i in range(count):
            bar_time = now - timedelta(minutes=(count - i))
            drift = (self.rng.random() - 0.48) * contract.price_tick * 8
            open_p = round(curr_price, 4)
            close_p = round(curr_price + drift, 4)
            high_p = round(max(open_p, close_p) + self.rng.random() * contract.price_tick * 2, 4)
            low_p = round(min(open_p, close_p) - self.rng.random() * contract.price_tick * 2, 4)
            vol = round(20 + self.rng.random() * 80, 0)

            bar = BarData(
                symbol=contract.symbol,
                exchange=contract.exchange,
                datetime=bar_time,
                interval=interval,
                volume=vol,
                turnover=round(close_p * vol * contract.size, 2),
                open_price=open_p,
                high_price=high_p,
                low_price=low_p,
                close_price=close_p,
                gateway_name=self.gateway_name,
            )
            bars.append(bar)
            curr_price = close_p

        return bars
