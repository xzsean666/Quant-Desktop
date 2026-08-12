import { generateId } from '@quant/shared';
import { Order, Trade, SessionMode } from '../domain/contracts';
import { DemoRunConfig, DemoRunResult } from '../domain/strategy-contracts';
import { DemoMarketFixture } from '../adapters/demo/market-fixture';
import { DemoMatchingEngine } from '../adapters/demo/matching-engine';
import { InMemoryTradingStore } from '../adapters/memory/trading-store';

export class StrategyDemoRunnerService {
  private fixture: DemoMarketFixture;
  private engine: DemoMatchingEngine;
  private store: InMemoryTradingStore;

  constructor(
    fixture?: DemoMarketFixture,
    engine?: DemoMatchingEngine,
    store?: InMemoryTradingStore
  ) {
    this.fixture = fixture || new DemoMarketFixture({ seed: 42 });
    this.engine = engine || new DemoMatchingEngine(this.fixture);
    this.store = store || new InMemoryTradingStore();
  }

  public async runDemoSmoke(config: DemoRunConfig): Promise<DemoRunResult> {
    const startTime = Date.now();
    const mode: SessionMode = 'DEMO';
    const ticksCount = config.ticks_or_bars_count || 50;

    let ordersPlaced = 0;
    let ordersFilled = 0;
    let ordersCancelled = 0;
    let ordersRejected = 0;
    let maxPosition = 0;
    let currentPosition = 0;
    let realizedPnl = 0;
    let eventsCount = 0;

    const symbol = config.symbol || 'IF2406.CFFEX';
    const maxPosLimit = Number(config.parameters.max_position || 5);
    const fixedSize = Number(config.parameters.fixed_size || 1);
    const cancelOnStop = config.parameters.cancel_on_stop !== false;

    // Simulate tick cycle and strategy logic
    for (let i = 0; i < ticksCount; i++) {
      const tick = this.fixture.generateTick(symbol);

      // Strategy signals (e.g. oscillating buy/sell signals for demo smoke)
      if (i % 10 === 2 && currentPosition + fixedSize <= maxPosLimit) {
        // Buy signal
        try {
          const clientReqId = `req_smoke_${config.strategy_run_id}_${i}`;
          const matchResult = this.engine.submitOrder({
            symbol,
            side: 'BUY',
            offset: 'OPEN',
            order_type: 'LIMIT',
            price: tick.ask_price_1,
            quantity: fixedSize,
            client_request_id: clientReqId,
            strategy_id: config.strategy_id,
            strategy_run_id: config.strategy_run_id,
          }, tick);

          this.store.saveOrder(matchResult.order);
          ordersPlaced++;

          if (matchResult.trades.length > 0) {
            for (const t of matchResult.trades) {
              this.store.saveTrade(t);
              ordersFilled++;
              currentPosition += fixedSize;
              if (currentPosition > maxPosition) maxPosition = currentPosition;
            }
          }
        } catch {
          ordersRejected++;
        }
      } else if (i % 10 === 7 && currentPosition > 0) {
        // Sell to close signal
        try {
          const clientReqId = `req_smoke_${config.strategy_run_id}_${i}`;
          const matchResult = this.engine.submitOrder({
            symbol,
            side: 'SELL',
            offset: 'CLOSE',
            order_type: 'LIMIT',
            price: tick.bid_price_1,
            quantity: fixedSize,
            client_request_id: clientReqId,
            strategy_id: config.strategy_id,
            strategy_run_id: config.strategy_run_id,
          }, tick);

          this.store.saveOrder(matchResult.order);
          ordersPlaced++;

          if (matchResult.trades.length > 0) {
            for (const t of matchResult.trades) {
              this.store.saveTrade(t);
              ordersFilled++;
              currentPosition -= fixedSize;
              realizedPnl += (t.price - 3500) * fixedSize * 300;
            }
          }
        } catch {
          ordersRejected++;
        }
      }
    }

    // Handle Stop & Cancel Outstanding Orders
    if (cancelOnStop) {
      const activeOrders = this.store
        .listOrders(mode, { strategy_id: config.strategy_id })
        .filter((o) => ['SUBMITTING', 'ACCEPTED', 'PARTIALLY_FILLED'].includes(o.status));

      for (const ord of activeOrders) {
        try {
          this.engine.cancelOrder(ord.order_id);
          this.store.saveOrder({
            ...ord,
            status: 'CANCELLED',
            updated_at: new Date().toISOString(),
          });
          ordersCancelled++;
        } catch {
          // ignore already filled or cancelled
        }
      }
    }

    const durationMs = Date.now() - startTime;
    eventsCount = ordersPlaced + ordersFilled + ordersCancelled;

    return {
      strategy_id: config.strategy_id,
      strategy_run_id: config.strategy_run_id,
      order_count: ordersPlaced,
      filled_count: ordersFilled,
      cancelled_count: ordersCancelled,
      rejected_count: ordersRejected,
      realized_pnl: Number(realizedPnl.toFixed(2)),
      unrealized_pnl: 0,
      max_position: maxPosition,
      events_count: eventsCount,
      passed: ordersRejected === 0,
      duration_ms: durationMs,
      executed_at: new Date().toISOString(),
    };
  }
}
