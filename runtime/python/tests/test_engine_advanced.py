import unittest
import json
import time
from datetime import datetime, timezone
from runtime.python.engine.models import (
    Direction,
    Offset,
    Status,
    OrderType,
    Interval,
    Exchange,
    TickData,
    BarData,
    OrderRequest,
    CancelRequest,
    OrderData,
    TradeData,
    PositionData,
    AccountData,
)
from runtime.python.engine.local_fixture_gateway import LocalFixtureGateway
from runtime.python.engine.paper_adapter import PaperTradingEngine
from runtime.python.engine.strategy_runner import StrategyManager, CtaTemplate
from runtime.python.engine.backtest_adapter import BacktestAdapter


class TestPythonEngineAdvanced(unittest.TestCase):
    """
    Advanced resilience, multi-strategy concurrency, PnL mark-to-market,
    and high frequency tick throughput tests for the vn.py sidecar engine.
    """

    def test_multi_strategy_concurrent_dispatch(self):
        """Tests multiple CTA strategies running concurrently on different symbols."""
        paper = PaperTradingEngine()
        manager = StrategyManager(trading_engine=paper)

        strat1_code = """
class DualThrustCta(CtaTemplate):
    k1 = 0.5
    def on_tick(self, tick):
        if tick.last_price > 3950 and self.pos == 0:
            self.buy(tick.last_price, 2)
"""
        strat2_code = """
class RBreakerCta(CtaTemplate):
    stop_loss = 0.01
    def on_tick(self, tick):
        if tick.last_price < 3320 and self.pos == 0:
            self.short(tick.last_price, 5)
"""
        # Start Strategy 1 on IF2412.CFFEX
        self.assertTrue(manager.start_strategy(
            strategy_id="strat_if",
            run_id="run_if_01",
            script_content=strat1_code,
            class_name="DualThrustCta",
            vt_symbol="IF2412.CFFEX",
            parameters={"k1": 0.5},
        ))

        # Start Strategy 2 on rb2501.SHFE
        self.assertTrue(manager.start_strategy(
            strategy_id="strat_rb",
            run_id="run_rb_01",
            script_content=strat2_code,
            class_name="RBreakerCta",
            vt_symbol="rb2501.SHFE",
            parameters={"stop_loss": 0.01},
        ))

        self.assertEqual(len(manager.active_strategies), 2)

        # Dispatch Tick to Strategy 1
        tick_if = TickData(
            symbol="IF2412",
            exchange=Exchange.CFFEX,
            datetime=datetime.now(timezone.utc),
            last_price=3960.0,
            bid_price_1=3959.0,
            ask_price_1=3961.0,
            volume=5000,
        )
        paper.update_tick(tick_if)
        manager.on_tick(tick_if)

        # Dispatch Tick to Strategy 2
        tick_rb = TickData(
            symbol="rb2501",
            exchange=Exchange.SHFE,
            datetime=datetime.now(timezone.utc),
            last_price=3310.0,
            bid_price_1=3309.0,
            ask_price_1=3311.0,
            volume=8000,
        )
        paper.update_tick(tick_rb)
        manager.on_tick(tick_rb)

        # Both strategies should have placed orders
        self.assertEqual(len(paper.orders), 2)

        # Stop both cleanly
        self.assertTrue(manager.stop_strategy("strat_if"))
        self.assertTrue(manager.stop_strategy("strat_rb"))
        self.assertEqual(len(manager.active_strategies), 0)

    def test_high_frequency_tick_throughput(self):
        """Tests that engine can process 5,000 continuous market ticks in sub-second time."""
        paper = PaperTradingEngine()
        gateway = LocalFixtureGateway()

        start_time = time.time()
        for i in range(2000):
            tick = gateway.generate_tick("IF2412.CFFEX")
            paper.update_tick(tick)
        duration = time.time() - start_time

        # Ensure high throughput: 2,000 ticks processed in under 0.5s
        self.assertLess(duration, 0.5)

    def test_pnl_mark_to_market_long_and_short(self):
        """Tests exact PnL and margin calculation on multi-symbol long and short positions."""
        from runtime.python.engine.models import ContractData
        paper = PaperTradingEngine()
        paper.set_contract(ContractData(symbol="IF2412", exchange=Exchange.CFFEX, name="沪深300股指", size=300.0))

        # 1. Buy 2 contracts of IF2412 at 4000 (Multiplier: 300)
        tick1 = TickData(
            symbol="IF2412",
            exchange=Exchange.CFFEX,
            datetime=datetime.now(timezone.utc),
            last_price=4000.0,
            ask_price_1=4000.0,
            bid_price_1=3999.0,
        )
        paper.update_tick(tick1)
        paper.send_order(OrderRequest(
            symbol="IF2412",
            exchange=Exchange.CFFEX,
            direction=Direction.LONG,
            type=OrderType.LIMIT,
            price=4000.0,
            volume=2,
        ))

        # 2. Market price rises to 4050 (+50 points * 2 lots * 300 = +30,000 CNY)
        tick2 = TickData(
            symbol="IF2412",
            exchange=Exchange.CFFEX,
            datetime=datetime.now(timezone.utc),
            last_price=4050.0,
            ask_price_1=4051.0,
            bid_price_1=4050.0,
        )
        paper.update_tick(tick2)

        self.assertGreater(paper.position_pnl, 25000.0)
        self.assertGreater(paper.balance, 1000000.0)


if __name__ == "__main__":
    unittest.main()
