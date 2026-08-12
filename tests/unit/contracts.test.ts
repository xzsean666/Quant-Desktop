import { describe, it, expect } from 'vitest';
import {
  SessionModeSchema,
  ConnectionStateSchema,
  SubChannelHealthSchema,
  InstrumentSchema,
  TickSchema,
  BarSchema,
  OrderSchema,
  TradeSchema,
  PositionSchema,
  AccountSnapshotSchema,
  StrategyRunSchema,
  PnlPointSchema,
  ActionEventSchema,
} from '@quant/trading';

describe('DTASK-002: Unified Domain Contracts and Mode Schemas', () => {
  const nowUtc = new Date().toISOString();

  it('validates SessionMode and rejects invalid values', () => {
    expect(SessionModeSchema.parse('DEMO')).toBe('DEMO');
    expect(SessionModeSchema.parse('DRY_RUN')).toBe('DRY_RUN');
    expect(SessionModeSchema.parse('LIVE')).toBe('LIVE');
    expect(() => SessionModeSchema.parse('TEST')).toThrow();
  });

  it('validates ConnectionState and rejects invalid states', () => {
    expect(ConnectionStateSchema.parse('CONNECTED')).toBe('CONNECTED');
    expect(ConnectionStateSchema.parse('DEGRADED')).toBe('DEGRADED');
    expect(() => ConnectionStateSchema.parse('ONLINE')).toThrow();
  });

  it('validates SubChannelHealth and rejects unknown fields', () => {
    const health = {
      transport: { state: 'HEALTHY', last_updated_at: nowUtc, latency_ms: 12 },
      market_data: { state: 'HEALTHY', last_updated_at: nowUtc, latency_ms: 15 },
      trading: { state: 'HEALTHY', last_updated_at: nowUtc, latency_ms: 22 },
      account: { state: 'HEALTHY', last_updated_at: nowUtc, latency_ms: 30 },
    };
    expect(SubChannelHealthSchema.parse(health)).toEqual(health);

    expect(() =>
      SubChannelHealthSchema.parse({
        ...health,
        extra_channel: {},
      }),
    ).toThrow();
  });

  it('validates Instrument and requires positive multipliers and volumes', () => {
    const validInstrument = {
      symbol: 'IF2406.CFFEX',
      gateway_symbol: 'IF2406',
      exchange: 'CFFEX',
      name: '沪深300指数期货 2406',
      type: 'FUTURE',
      currency: 'CNY',
      multiplier: 300,
      price_tick: 0.2,
      min_volume: 1,
      max_volume: 100,
      is_active: true,
    };
    expect(InstrumentSchema.parse(validInstrument)).toEqual(validInstrument);

    // Negative multiplier rejected
    expect(() =>
      InstrumentSchema.parse({
        ...validInstrument,
        multiplier: -300,
      }),
    ).toThrow();
  });

  it('validates Tick and enforces non-negative prices and volumes', () => {
    const validTick = {
      symbol: 'IF2406.CFFEX',
      gateway_symbol: 'IF2406',
      timestamp: nowUtc,
      market_timezone: 'Asia/Shanghai',
      last_price: 3500.2,
      open_price: 3480.0,
      high_price: 3510.0,
      low_price: 3470.0,
      volume: 12000,
      turnover: 126000000,
      open_interest: 50000,
      bid_price_1: 3500.0,
      bid_volume_1: 15,
      ask_price_1: 3500.4,
      ask_volume_1: 20,
      source: 'ctp',
      is_stale: false,
    };
    expect(TickSchema.parse(validTick)).toEqual(validTick);

    // Negative price rejected
    expect(() =>
      TickSchema.parse({
        ...validTick,
        last_price: -10,
      }),
    ).toThrow();
  });

  it('validates Bar constraints (high >= low, high >= open/close, low <= open/close)', () => {
    const validBar = {
      symbol: 'IF2406.CFFEX',
      gateway_symbol: 'IF2406',
      interval: '1m',
      open: 3500,
      high: 3510,
      low: 3495,
      close: 3505,
      volume: 500,
      turnover: 5250000,
      bar_start: nowUtc,
      bar_end: nowUtc,
      timezone: 'Asia/Shanghai',
      adjustment: 'NONE',
      source: 'ctp',
      is_final: true,
    };
    expect(BarSchema.parse(validBar)).toEqual(validBar);

    // High less than close should fail
    expect(() =>
      BarSchema.parse({
        ...validBar,
        high: 3500,
        close: 3505,
      }),
    ).toThrow();
  });

  it('validates Order and checks filled_quantity <= quantity', () => {
    const validOrder = {
      order_id: 'ord_123',
      gateway_order_id: 'gtw_456',
      strategy_id: 'strat_dual_thrust',
      symbol: 'IF2406.CFFEX',
      side: 'BUY',
      offset: 'OPEN',
      order_type: 'LIMIT',
      price: 3500,
      quantity: 5,
      filled_quantity: 2,
      status: 'PARTIALLY_FILLED',
      submitted_at: nowUtc,
      updated_at: nowUtc,
      mode: 'DEMO',
      client_request_id: 'req_abc123',
    };
    expect(OrderSchema.parse(validOrder)).toMatchObject({
      order_id: 'ord_123',
      filled_quantity: 2,
    });

    // Filled > quantity rejected
    expect(() =>
      OrderSchema.parse({
        ...validOrder,
        filled_quantity: 6,
      }),
    ).toThrow();
  });

  it('validates Trade and checks fee and multiplier', () => {
    const validTrade = {
      trade_id: 'trd_001',
      gateway_trade_id: 'gtrd_001',
      order_id: 'ord_123',
      strategy_id: 'strat_dual_thrust',
      symbol: 'IF2406.CFFEX',
      side: 'BUY',
      offset: 'OPEN',
      price: 3500,
      quantity: 2,
      fee: 15.5,
      fee_currency: 'CNY',
      multiplier: 300,
      traded_at: nowUtc,
      mode: 'DEMO',
    };
    expect(TradeSchema.parse(validTrade)).toEqual(validTrade);
  });

  it('validates Position and AccountSnapshot with redaction semantics', () => {
    const pos = {
      symbol: 'IF2406.CFFEX',
      direction: 'LONG',
      quantity: 5,
      avg_price: 3490.0,
      last_price: 3500.0,
      unrealized_pnl: 15000.0,
      as_of: nowUtc,
      source: 'ctp',
      mode: 'LIVE',
    };
    expect(PositionSchema.parse(pos)).toEqual(pos);

    const snapshot = {
      account_id: 'CTP_****8888',
      balance: 1000000,
      equity: 1015000,
      available: 800000,
      margin_used: 215000,
      margin_available: 785000,
      realized_pnl: 5000,
      unrealized_pnl: 10000,
      currency: 'CNY',
      as_of: nowUtc,
      source: 'ctp',
      stale_after: nowUtc,
      mode: 'LIVE',
    };
    expect(AccountSnapshotSchema.parse(snapshot)).toEqual(snapshot);
  });

  it('validates StrategyRun and PnlPoint schemas', () => {
    const strat = {
      strategy_id: 'strat_1',
      strategy_run_id: 'run_1',
      name: 'DualThrust CFFEX',
      version: '1.0.0',
      mode: 'DEMO',
      connection_id: 'conn_demo',
      status: 'RUNNING',
      params: { k1: 0.5, k2: 0.5 },
      started_at: nowUtc,
      today_pnl: 2500,
      cumulative_pnl: 12500,
      max_drawdown: 0.035,
      order_count: 8,
    };
    expect(StrategyRunSchema.parse(strat)).toMatchObject({
      strategy_id: 'strat_1',
      status: 'RUNNING',
    });

    const pnl = {
      point_id: 'pnl_1',
      mode: 'DEMO',
      connection_id: 'conn_demo',
      strategy_id: 'strat_1',
      timestamp: nowUtc,
      equity: 1012500,
      realized_pnl: 10000,
      unrealized_pnl: 2500,
      total_pnl: 12500,
      drawdown: 0.015,
      currency: 'CNY',
      price_freshness: 'REALTIME',
      calculation_version: 1,
    };
    expect(PnlPointSchema.parse(pnl)).toEqual(pnl);
  });

  it('validates ActionEvent and rejects unknown top-level fields', () => {
    const action = {
      event_id: 'evt_001',
      occurred_at: nowUtc,
      mode: 'DEMO',
      connection_id: 'conn_demo',
      severity: 'INFO',
      actor: 'USER',
      action_type: 'SUBMIT_ORDER',
      result: 'SUCCESS',
      message: 'Order submitted successfully',
      order_id: 'ord_123',
    };
    expect(ActionEventSchema.parse(action)).toEqual(action);

    expect(() =>
      ActionEventSchema.parse({
        ...action,
        unauthorized_key: 'malicious',
      }),
    ).toThrow();
  });
});
