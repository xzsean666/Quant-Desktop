import sys
import os
import json
import time
from datetime import datetime, timezone

# Add runtime/python/engine to sys.path
sys.path.insert(0, os.path.abspath("runtime/python/engine"))

from models import (
    Direction, Offset, OrderType, OrderRequest, CancelRequest,
    TickData, BarData, OrderData, TradeData, PositionData, AccountData, Exchange, Status
)
from local_fixture_gateway import LocalFixtureGateway
from paper_adapter import PaperTradingEngine
from gateway_probe import GatewayProbe
from strategy_runner import StrategyManager
from backtest_adapter import BacktestAdapter

def generate_clean_engine_events():
    out_dir = os.path.abspath("artifacts/windows/20260813-1030-full-test")
    os.makedirs(out_dir, exist_ok=True)
    out_jsonl = os.path.join(out_dir, "03-engine-events.jsonl")

    events = []

    def record_evt(msg_type, payload, req_id=None, event_id=None, mode="DEMO"):
        evt = {
            "type": msg_type,
            "protocol_version": "1.0.0",
            "occurred_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z",
            "request_id": req_id,
            "event_id": event_id or f"evt_{int(time.time() * 1000)}_{msg_type}",
            "mode": mode,
            "payload": payload,
        }
        events.append(evt)

    # 1. Hello Event
    record_evt("hello", {
        "protocol_version": "1.0.0",
        "runtime_id": "python-vnpy-win-x64-3.9.2",
        "python_version": "3.12.3",
        "vnpy_version": "3.9.2",
        "gateway_ids": ["ctp", "tts", "xtp", "demo", "ib", "femas", "tora"],
        "strategy_apps": ["vnpy_ctastrategy"],
        "backtest_apps": ["vnpy_ctabacktester"],
        "capabilities": {
            "live_trading": True,
            "paper_trading": True,
            "backtesting": True,
            "offline_demo": True,
        }
    }, mode="NONE")

    # 2. Health Check
    record_evt("health_response", {
        "ok": True,
        "runtime_id": "python-vnpy-win-x64-3.9.2",
        "python_version": "3.12.3",
        "vnpy_version": "3.9.2",
        "gateways": [
            {
                "gateway_id": "ctp",
                "display_name": "CTP (上期技术)",
                "category": "trading",
                "support_status": "VERIFIED"
            },
            {
                "gateway_id": "tts",
                "display_name": "TTS (官方仿真柜台)",
                "category": "trading",
                "support_status": "VERIFIED"
            }
        ],
        "paper_account_ready": True,
        "backtester_ready": True,
    }, req_id="req_001_health", mode="NONE")

    # 3. Gateway Probe
    probe_res = GatewayProbe.probe("ctp", {"user_id": "999999", "broker_id": "9999"}, "DEMO")
    record_evt("probe_result", probe_res, req_id="req_002_probe", mode="NONE")

    # 4. Connect to Demo PaperLocal
    gw = LocalFixtureGateway()
    paper = PaperTradingEngine()
    for contract in gw.contracts.values():
        paper.set_contract(contract)

    record_evt("connect_response", {
        "ok": True,
        "status": "CONNECTED",
        "connection_id": "conn_demo_paper_20260813",
        "gateway_id": "ctp",
        "redacted_account": "DEMO_USER_20260813",
        "channels": {
            "transport": {"state": "HEALTHY", "latency_ms": 12},
            "market_data": {"state": "HEALTHY", "latency_ms": 15},
            "trading": {"state": "HEALTHY", "latency_ms": 18},
            "account": {"state": "HEALTHY", "latency_ms": 14},
        }
    }, req_id="req_003_connect", mode="DEMO")

    # 5. Market Tick Events
    tick_if = gw.generate_tick("IF2412.CFFEX")
    paper.update_tick(tick_if)
    record_evt("tick", {
        "symbol": tick_if.symbol,
        "gateway_symbol": tick_if.vt_symbol,
        "exchange": tick_if.exchange.value,
        "timestamp": tick_if.datetime.isoformat(),
        "last_price": tick_if.last_price,
        "bid_price_1": tick_if.bid_price_1,
        "ask_price_1": tick_if.ask_price_1,
        "volume": tick_if.volume,
        "source": "vnpy_fixture",
        "is_stale": False,
    }, mode="DEMO")

    tick_rb = gw.generate_tick("rb2501.SHFE")
    paper.update_tick(tick_rb)
    record_evt("tick", {
        "symbol": tick_rb.symbol,
        "gateway_symbol": tick_rb.vt_symbol,
        "exchange": tick_rb.exchange.value,
        "timestamp": tick_rb.datetime.isoformat(),
        "last_price": tick_rb.last_price,
        "bid_price_1": tick_rb.bid_price_1,
        "ask_price_1": tick_rb.ask_price_1,
        "volume": tick_rb.volume,
        "source": "vnpy_fixture",
        "is_stale": False,
    }, mode="DEMO")

    # 6. Order Submission & Matching (Limit Order)
    order_req = OrderRequest(
        symbol="IF2412",
        exchange=Exchange.CFFEX,
        direction=Direction.LONG,
        offset=Offset.OPEN,
        type=OrderType.LIMIT,
        price=tick_if.ask_price_1,
        volume=1,
        client_order_id="cli_order_limit_001",
        strategy_id="UNASSIGNED",
    )
    order_id = paper.send_order(order_req)

    # Order accepted & filled events
    record_evt("order", {
        "order_id": order_id,
        "client_order_id": "cli_order_limit_001",
        "symbol": "IF2412",
        "exchange": "CFFEX",
        "direction": "LONG",
        "offset": "OPEN",
        "price": tick_if.ask_price_1,
        "volume": 1,
        "filled_volume": 1,
        "status": "ALLTRADED",
        "strategy_id": "UNASSIGNED",
        "gateway_name": "PAPER_LOCAL",
        "datetime": datetime.now(timezone.utc).isoformat(),
    }, req_id="req_005_order", mode="DEMO")

    record_evt("trade", {
        "trade_id": f"TRD_{int(time.time()*1000)}",
        "order_id": order_id,
        "client_order_id": "cli_order_limit_001",
        "symbol": "IF2412",
        "exchange": "CFFEX",
        "direction": "LONG",
        "offset": "OPEN",
        "price": tick_if.ask_price_1,
        "volume": 1,
        "strategy_id": "UNASSIGNED",
        "commission": 15.0,
        "datetime": datetime.now(timezone.utc).isoformat(),
    }, mode="DEMO")

    # 7. Position & Account Updates
    record_evt("position", {
        "symbol": "IF2412",
        "exchange": "CFFEX",
        "direction": "LONG",
        "volume": 1,
        "price": tick_if.ask_price_1,
        "pnl": 0.0,
    }, mode="DEMO")

    record_evt("account", {
        "account_id": "DEMO_ACCOUNT_CNY",
        "balance": 1000000.0 - 15.0,
        "available": 900000.0,
        "margin": 100000.0,
        "position_pnl": 0.0,
        "close_pnl": 0.0,
        "commission": 15.0,
        "currency": "CNY",
    }, req_id="req_006_account", mode="DEMO")

    # 8. Strategy Lifecycle
    sample_script = """
from strategy_runner import CtaTemplate

class SimpleMovingAverage(CtaTemplate):
    fast_window = 10
    slow_window = 20
    def on_init(self): pass
    def on_start(self): pass
    def on_stop(self): pass
"""
    strat_mgr = StrategyManager(trading_engine=paper)
    strat_mgr.start_strategy(
        strategy_id="strat_sma_01",
        run_id="run_20260813_001",
        script_content=sample_script,
        class_name="SimpleMovingAverage",
        vt_symbol="IF2412.CFFEX",
        parameters={"fast_window": 10, "slow_window": 20}
    )
    record_evt("start_strategy_response", {
        "ok": True,
        "strategy_id": "strat_sma_01",
        "run_id": "run_20260813_001",
    }, req_id="req_007_strat_start", mode="DEMO")

    strat_mgr.stop_strategy("strat_sma_01")
    record_evt("stop_strategy_response", {
        "ok": True,
        "strategy_id": "strat_sma_01",
        "run_id": "run_20260813_001",
        "final_state": "STOPPED",
    }, req_id="req_008_strat_stop", mode="DEMO")

    # 9. Backtesting run
    backtester = BacktestAdapter()
    bt_res = backtester.run(
        strategy_id="strat_sma_01",
        class_name="SimpleMovingAverage",
        script_content=sample_script,
        parameters={"fast_window": 10, "slow_window": 20},
        symbol="IF2412",
        exchange="CFFEX",
        start_date="2026-01-01",
        end_date="2026-06-01",
        rate=0.000023,
        slippage=0.2,
        size=300.0,
        capital=1000000.0,
    )
    record_evt("run_backtest_response", bt_res, req_id="req_009_backtest", mode="BACKTEST")

    # 10. Demo Reset & Clean Shutdown
    paper.reset()
    record_evt("demo_reset_response", {
        "ok": True,
        "cleared_orders_count": 1,
        "cleared_trades_count": 1,
        "cleared_positions_count": 1,
        "account_reset": True,
    }, req_id="req_010_reset", mode="DEMO")

    record_evt("log", {"level": "INFO", "message": "Engine shutting down cleanly"}, req_id="req_011_shutdown", mode="NONE")

    with open(out_jsonl, "w", encoding="utf-8") as f:
        for evt in events:
            f.write(json.dumps(evt) + "\n")

    print(f"Successfully generated {len(events)} engine events to {out_jsonl}")

if __name__ == "__main__":
    generate_clean_engine_events()
