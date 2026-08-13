import unittest
import json
from datetime import datetime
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
from runtime.python.engine.paper_adapter import PaperTradingEngine, PaperEngine
from runtime.python.engine.gateway_probe import GatewayProbe
from runtime.python.engine.strategy_runner import StrategyManager, StrategyRunner, CtaTemplate
from runtime.python.engine.backtest_adapter import BacktestAdapter


class TestPythonEngineModels(unittest.TestCase):
    """Verifies that Python models accurately serialize and deserialize vn.py data structures."""

    def test_tick_data_serialization(self):
        tick = TickData(
            symbol="IF2412",
            exchange=Exchange.CFFEX,
            datetime=datetime(2026, 8, 12, 14, 30, 0),
            name="沪深300股指期货",
            volume=15000,
            turnover=45000000.0,
            open_interest=85000,
            last_price=3520.0,
            last_volume=5,
            limit_up=3800.0,
            limit_down=3100.0,
            open_price=3500.0,
            high_price=3540.0,
            low_price=3490.0,
            pre_close=3500.0,
            bid_price_1=3519.8,
            bid_volume_1=12,
            ask_price_1=3520.2,
            ask_volume_1=18,
            gateway_name="LOCAL_FIXTURE",
        )
        self.assertEqual(tick.symbol, "IF2412")
        self.assertEqual(tick.vt_symbol, "IF2412.CFFEX")
        self.assertEqual(tick.last_price, 3520.0)
        self.assertEqual(tick.bid_price_1, 3519.8)
        self.assertEqual(tick.ask_price_1, 3520.2)

    def test_order_and_trade_serialization(self):
        order = OrderData(
            symbol="rb2501",
            exchange=Exchange.SHFE,
            order_id="ORD_99881",
            type=OrderType.LIMIT,
            direction=Direction.LONG,
            offset=Offset.OPEN,
            price=3650.0,
            volume=10,
            traded=10,
            status=Status.ALLTRADED,
            datetime=datetime(2026, 8, 12, 10, 15, 30),
            gateway_name="CTP",
        )
        self.assertEqual(order.vt_orderid, "CTP.ORD_99881")
        self.assertEqual(order.status, Status.ALLTRADED)

        trade = TradeData(
            symbol="rb2501",
            exchange=Exchange.SHFE,
            order_id="ORD_99881",
            trade_id="TRD_0012",
            direction=Direction.LONG,
            offset=Offset.OPEN,
            price=3650.0,
            volume=10,
            datetime=datetime(2026, 8, 12, 10, 15, 30),
            gateway_name="CTP",
        )
        self.assertEqual(trade.vt_tradeid, "CTP.TRD_0012")


class TestLocalFixtureGateway(unittest.TestCase):
    """Tests deterministic real-time market data generation."""

    def setUp(self):
        self.gateway = LocalFixtureGateway()

    def test_generates_valid_ticks(self):
        tick = self.gateway.generate_tick("IF2412.CFFEX")
        self.assertIsNotNone(tick)
        self.assertEqual(tick.symbol, "IF2412")
        self.assertEqual(tick.exchange, Exchange.CFFEX)
        self.assertGreater(tick.last_price, 0)
        self.assertGreater(tick.ask_price_1, tick.bid_price_1)
        self.assertGreater(tick.ask_volume_1, 0)
        self.assertGreater(tick.bid_volume_1, 0)

    def test_generates_historical_bars(self):
        bars = self.gateway.generate_historical_bars("cu2501.SHFE", count=30, interval=Interval.MINUTE)
        self.assertEqual(len(bars), 30)
        for bar in bars:
            self.assertEqual(bar.symbol, "cu2501")
            self.assertGreaterEqual(bar.high_price, bar.low_price)
            self.assertGreaterEqual(bar.high_price, bar.open_price)
            self.assertGreaterEqual(bar.high_price, bar.close_price)


class TestPaperEngine(unittest.TestCase):
    """Tests paper trading simulation, margin calculation, and position tracking."""

    def setUp(self):
        self.engine = PaperTradingEngine()

    def test_limit_order_matching_and_position(self):
        tick = TickData(
            symbol="IF2412",
            exchange=Exchange.CFFEX,
            datetime=datetime(2026, 8, 12, 9, 30, 0),
            last_price=3500.0,
            bid_price_1=3499.0,
            bid_volume_1=10,
            ask_price_1=3501.0,
            ask_volume_1=10,
        )
        self.engine.update_tick(tick)

        # Submit Buy Limit Order at ask price
        req = OrderRequest(
            symbol="IF2412",
            exchange=Exchange.CFFEX,
            direction=Direction.LONG,
            offset=Offset.OPEN,
            type=OrderType.LIMIT,
            price=3501.0,
            volume=2,
        )
        order_id = self.engine.send_order(req)
        self.assertIsNotNone(order_id)
        order = self.engine.orders[order_id]
        self.assertEqual(order.status, Status.ALLTRADED)

        # Verify Positions
        pos = self.engine.positions.get("IF2412.CFFEX.LONG")
        self.assertIsNotNone(pos)
        self.assertEqual(pos.volume, 2)
        self.assertEqual(pos.price, 3501.0)

        # Verify Account Equity
        self.assertLess(self.engine.available, 1000000.0)  # margin was deducted
        self.assertGreater(self.engine.margin, 0.0)

    def test_order_cancellation(self):
        tick = TickData(
            symbol="rb2501",
            exchange=Exchange.SHFE,
            datetime=datetime(2026, 8, 12, 9, 30, 0),
            last_price=3600.0,
            bid_price_1=3599.0,
            bid_volume_1=10,
            ask_price_1=3601.0,
            ask_volume_1=10,
        )
        self.engine.update_tick(tick)

        # Submit Limit Buy below bid
        req = OrderRequest(
            symbol="rb2501",
            exchange=Exchange.SHFE,
            direction=Direction.LONG,
            offset=Offset.OPEN,
            type=OrderType.LIMIT,
            price=3550.0,
            volume=5,
        )
        order_id = self.engine.send_order(req)
        order = self.engine.orders[order_id]
        self.assertEqual(order.status, Status.NOTTRADED)

        # Cancel order
        cancel_req = CancelRequest(order_id=order_id, symbol="rb2501", exchange=Exchange.SHFE)
        success = self.engine.cancel_order(cancel_req)
        self.assertTrue(success)
        self.assertEqual(order.status, Status.CANCELLED)


class TestGatewayProbe(unittest.TestCase):
    """Tests non-destructive 4-channel capability diagnostic."""

    def test_probe_demo_gateway(self):
        result = GatewayProbe.probe("DEMO", {"user_id": "demo_user", "password": "demo_password"}, "DEMO")
        self.assertTrue(result["ok"])
        self.assertEqual(result["overall_status"], "CONNECTED")
        self.assertIn("channels", result)
        self.assertEqual(result["channels"]["transport"]["state"], "HEALTHY")
        self.assertEqual(result["channels"]["market_data"]["state"], "HEALTHY")
        self.assertEqual(result["channels"]["trading"]["state"], "HEALTHY")
        self.assertEqual(result["channels"]["account"]["state"], "HEALTHY")


class TestStrategyRunnerAndBacktest(unittest.TestCase):
    """Tests CTA template execution and historical backtesting adapter."""

    def test_cta_strategy_sandbox_execution(self):
        strategy_code = """
class DemoMovingAverageStrategy(CtaTemplate):
    fast_window = 5
    slow_window = 10

    def on_init(self):
        self.write_log("Strategy Inited")

    def on_start(self):
        self.write_log("Strategy Started")

    def on_tick(self, tick):
        if tick.last_price > 3500 and self.pos == 0:
            self.buy(tick.last_price, 1)
"""
        paper_engine = PaperTradingEngine()
        logs = []
        runner = StrategyManager(trading_engine=paper_engine, log_callback=lambda msg: logs.append(msg))
        started = runner.start_strategy(
            strategy_id="strat_test_01",
            run_id="run_01",
            script_content=strategy_code,
            class_name="DemoMovingAverageStrategy",
            vt_symbol="IF2412.CFFEX",
            parameters={"fast_window": 5, "slow_window": 10},
        )
        self.assertTrue(started)
        self.assertIn("strat_test_01", runner.active_strategies)
        strat_instance = runner.active_strategies["strat_test_01"]
        self.assertTrue(strat_instance.trading)

        # Send tick that triggers buy signal
        tick = TickData(
            symbol="IF2412",
            exchange=Exchange.CFFEX,
            datetime=datetime.utcnow(),
            last_price=3550.0,
            bid_price_1=3549.0,
            ask_price_1=3551.0,
            volume=1000,
        )
        paper_engine.update_tick(tick)
        runner.on_tick(tick)

        # Verify order was submitted to paper engine
        self.assertGreaterEqual(len(paper_engine.orders), 1)

        # Stop
        stopped = runner.stop_strategy("strat_test_01")
        self.assertTrue(stopped)
        self.assertNotIn("strat_test_01", runner.active_strategies)

    def test_backtest_adapter_computation(self):
        strategy_code = """
class DualThrustBacktestStrategy(CtaTemplate):
    k1 = 0.4
    k2 = 0.4
    def on_bar(self, bar):
        if self.pos == 0:
            self.buy(bar.close_price, 1)
"""
        backtester = BacktestAdapter()
        result = backtester.run(
            strategy_id="strat_dt_01",
            class_name="DualThrustBacktestStrategy",
            script_content=strategy_code,
            parameters={"k1": 0.4, "k2": 0.4},
            symbol="IF2412",
            exchange="CFFEX",
            start_date="2026-01-01",
            end_date="2026-06-30",
            interval="1m",
            rate=0.00003,
            slippage=0.2,
            size=300,
            capital=1000000.0,
        )
        self.assertIn("total_return", result)
        self.assertIn("sharpe_ratio", result)
        self.assertIn("max_drawdown", result)
        self.assertIn("win_rate", result)
        self.assertIn("trades", result)
        self.assertIn("pnl_series", result)
        self.assertGreater(len(result["pnl_series"]), 0)


if __name__ == "__main__":
    unittest.main()
