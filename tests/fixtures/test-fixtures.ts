import {
  Instrument,
  Tick,
  Bar,
  Order,
  Trade,
  Position,
  AccountSnapshot,
  StrategyRun,
  ActionEvent,
  SessionMode,
  OrderStatus,
  OrderSide,
  OrderOffset,
  OrderType,
} from '@quant/trading';

export const TEST_NOW = '2026-08-12T09:30:00.000Z';
export const TEST_SEED = 20260812;

// Mulberry32 deterministic generator for test fixtures
export class TestPRNG {
  private s: number;
  constructor(seed: number = TEST_SEED) {
    this.s = seed >>> 0;
  }
  next(): number {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

export const FIXTURE_INSTRUMENTS: Instrument[] = [
  {
    symbol: 'IF2406.CFFEX',
    name: '沪深300指数期货 2406',
    market: 'CFFEX',
    type: 'FUTURES',
    price_tick: 0.2,
    multiplier: 300,
    margin_ratio: 0.12,
    commission_rate: 0.00003,
    trading_hours: '09:30-11:30, 13:00-15:00',
    status: 'TRADING',
  },
  {
    symbol: 'RB2410.SHFE',
    name: '螺纹钢期货 2410',
    market: 'SHFE',
    type: 'FUTURES',
    price_tick: 1.0,
    multiplier: 10,
    margin_ratio: 0.1,
    commission_rate: 0.0001,
    trading_hours: '09:00-11:30, 13:30-15:00, 21:00-23:00',
    status: 'TRADING',
  },
  {
    symbol: '510300.SSE',
    name: '华泰柏瑞沪深300ETF',
    market: 'SSE',
    type: 'ETF',
    price_tick: 0.001,
    multiplier: 1,
    margin_ratio: 1.0,
    commission_rate: 0.00005,
    trading_hours: '09:30-11:30, 13:00-15:00',
    status: 'TRADING',
  },
];

export const FIXTURE_DEMO_ACCOUNT: AccountSnapshot = {
  account_id: 'DEMO_****8888',
  balance: 1000000.0,
  equity: 1000000.0,
  available: 800000.0,
  margin_used: 200000.0,
  margin_available: 800000.0,
  realized_pnl: 15420.0,
  unrealized_pnl: -3200.0,
  currency: 'CNY',
  as_of: TEST_NOW,
  source: 'demo_fixture',
  stale_after: 60,
};

export function createDeterministicTicks(symbol: string = 'IF2406.CFFEX', count: number = 20): Tick[] {
  const prng = new TestPRNG(TEST_SEED);
  let price = 3500.0;
  const ticks: Tick[] = [];
  const baseTime = new Date(TEST_NOW).getTime();

  for (let i = 0; i < count; i++) {
    const delta = (prng.next() - 0.48) * 4.0;
    price = Math.round((price + delta) * 5) / 5;
    const bid1 = price - 0.2;
    const ask1 = price + 0.2;

    ticks.push({
      symbol,
      timestamp: new Date(baseTime + i * 500).toISOString(),
      last_price: price,
      volume: 12000 + i * 15,
      open_interest: 45000 + i * 2,
      open_price: 3490.0,
      high_price: Math.max(3510.0, price),
      low_price: Math.min(3485.0, price),
      bid_depth: [
        { price: bid1, volume: 5 + (i % 3) },
        { price: bid1 - 0.2, volume: 10 + (i % 4) },
        { price: bid1 - 0.4, volume: 15 },
        { price: bid1 - 0.6, volume: 20 },
        { price: bid1 - 0.8, volume: 30 },
      ],
      ask_depth: [
        { price: ask1, volume: 6 + (i % 2) },
        { price: ask1 + 0.2, volume: 12 + (i % 5) },
        { price: ask1 + 0.4, volume: 18 },
        { price: ask1 + 0.6, volume: 25 },
        { price: ask1 + 0.8, volume: 35 },
      ],
      source: 'demo_fixture',
      market_timezone: 'Asia/Shanghai',
      is_stale: false,
    });
  }
  return ticks;
}

export function createDeterministicBars(symbol: string = 'IF2406.CFFEX', count: number = 10): Bar[] {
  const prng = new TestPRNG(TEST_SEED + 100);
  let price = 3490.0;
  const bars: Bar[] = [];
  const baseTime = new Date(TEST_NOW).getTime();

  for (let i = 0; i < count; i++) {
    const open = price;
    const close = Math.round((open + (prng.next() - 0.47) * 8.0) * 5) / 5;
    const high = Math.round((Math.max(open, close) + prng.next() * 3.0) * 5) / 5;
    const low = Math.round((Math.min(open, close) - prng.next() * 3.0) * 5) / 5;
    const volume = 200 + Math.floor(prng.next() * 300);
    price = close;

    bars.push({
      symbol,
      interval: '1m',
      open,
      high,
      low,
      close,
      volume,
      bar_start: new Date(baseTime - (count - i) * 60000).toISOString(),
      bar_end: new Date(baseTime - (count - i - 1) * 60000).toISOString(),
      timezone: 'Asia/Shanghai',
      source: 'demo_fixture',
      is_final: i < count - 1,
    });
  }
  return bars;
}

export function assertNoSecretsInText(content: string, forbiddenSecrets: string[] = ['SECRET_', 'password123', 'admin_token', 'ctp_app_secret']): void {
  for (const secret of forbiddenSecrets) {
    if (content.includes(secret)) {
      throw new Error(`[Security Violation] Secret detected in test artifact/page content: "${secret}"`);
    }
  }
}
