import { Instrument, Tick, Bar, BarAdjustment } from '../../domain/contracts';
import { getAllConfiguredInstruments, getExchangeSpec } from '../../domain/exchange-registry';

/**
 * Deterministic pseudo-random number generator (Mulberry32).
 */
export class SeededPRNG {
  private s: number;

  constructor(seed: number) {
    this.s = seed | 0;
  }

  public next(): number {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public nextRange(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
}

export const DEMO_INSTRUMENTS: Instrument[] = getAllConfiguredInstruments();

export interface DemoFixtureOptions {
  seed?: number;
  initialTime?: Date;
  playbackSpeed?: number;
}

export class DemoMarketFixture {
  private prng: SeededPRNG;
  private currentTime: Date;
  private playbackSpeed: number;
  private isPaused: boolean = false;
  private isStale: boolean = false;
  private instrumentPrices: Map<string, number> = new Map();

  constructor(options?: DemoFixtureOptions) {
    const seed = options?.seed ?? 42;
    this.prng = new SeededPRNG(seed);
    this.currentTime = options?.initialTime ?? new Date('2026-06-15T01:30:00.000Z'); // 09:30 Beijing time
    this.playbackSpeed = options?.playbackSpeed ?? 1;

    // Initial benchmark prices for all configured exchanges
    this.instrumentPrices.set('IF2406.CFFEX', 3500.0);
    this.instrumentPrices.set('IH2406.CFFEX', 2450.0);
    this.instrumentPrices.set('IC2406.CFFEX', 5200.0);
    this.instrumentPrices.set('TL2409.CFFEX', 106.85);
    this.instrumentPrices.set('RB2410.SHFE', 3620.0);
    this.instrumentPrices.set('CU2407.SHFE', 78500.0);
    this.instrumentPrices.set('AU2408.SHFE', 568.5);
    this.instrumentPrices.set('SC2408.INE', 612.4);
    this.instrumentPrices.set('EC2408.INE', 4250.0);
    this.instrumentPrices.set('M2409.DCE', 3420.0);
    this.instrumentPrices.set('I2409.DCE', 845.0);
    this.instrumentPrices.set('MA2409.CZCE', 2560.0);
    this.instrumentPrices.set('SA2409.CZCE', 2080.0);
    this.instrumentPrices.set('LC2407.GFEX', 98500.0);
    this.instrumentPrices.set('SI2409.GFEX', 12100.0);
    this.instrumentPrices.set('600519.SSE', 1720.5);
    this.instrumentPrices.set('510300.SSE', 3.562);
    this.instrumentPrices.set('588000.SSE', 0.825);
    this.instrumentPrices.set('000001.SZSE', 10.45);
    this.instrumentPrices.set('300750.SZSE', 215.8);
    this.instrumentPrices.set('159915.SZSE', 1.842);
    this.instrumentPrices.set('835185.BSE', 28.5);
    this.instrumentPrices.set('00700.HKEX', 382.4);
    this.instrumentPrices.set('HSI2406.HKEX', 18450.0);
    this.instrumentPrices.set('NQ2406.CME', 19850.25);
    this.instrumentPrices.set('ES2406.CME', 5480.5);
    this.instrumentPrices.set('ZN2409.CBOT', 108.75);
    this.instrumentPrices.set('CL2408.NYMEX', 81.25);
    this.instrumentPrices.set('GC2408.COMEX', 2340.5);
    this.instrumentPrices.set('FESX2406.EUREX', 5020.0);
    this.instrumentPrices.set('B2408.ICE', 85.3);
  }

  public setStale(stale: boolean): void {
    this.isStale = stale;
  }

  public setPlaybackSpeed(speed: number): void {
    if (speed <= 0) throw new Error('Playback speed must be positive');
    this.playbackSpeed = speed;
  }

  public pause(): void {
    this.isPaused = true;
  }

  public resume(): void {
    this.isPaused = false;
  }

  public getCurrentTime(): Date {
    return new Date(this.currentTime);
  }

  public advanceTimeSeconds(seconds: number): Date {
    this.currentTime = new Date(this.currentTime.getTime() + seconds * 1000 * this.playbackSpeed);
    return this.getCurrentTime();
  }

  public generateTick(symbol: string): Tick {
    const basePrice = this.instrumentPrices.get(symbol) ?? 3500.0;
    const delta = (this.prng.next() - 0.495) * (basePrice * 0.002);
    let newPrice = Math.round((basePrice + delta) * 1000) / 1000;

    const inst = DEMO_INSTRUMENTS.find((i) => i.symbol === symbol);
    const priceTick = inst?.price_tick ?? 0.2;
    const decimals = priceTick < 0.01 ? 3 : priceTick < 0.1 ? 2 : priceTick < 1 ? 1 : 0;
    newPrice = Number((Math.round(newPrice / priceTick) * priceTick).toFixed(decimals));

    this.instrumentPrices.set(symbol, newPrice);

    const bid1 = Number((newPrice - priceTick).toFixed(decimals));
    const ask1 = Number((newPrice + priceTick).toFixed(decimals));

    const exCode = symbol.split('.')[1] ?? 'CFFEX';
    const spec = getExchangeSpec(exCode);

    const tick: Tick = {
      symbol,
      gateway_symbol: symbol.split('.')[0] ?? symbol,
      timestamp: this.currentTime.toISOString(),
      market_timezone: spec?.timezone ?? 'Asia/Shanghai',
      last_price: newPrice,
      open_price: basePrice,
      high_price: Math.max(basePrice, newPrice),
      low_price: Math.min(basePrice, newPrice),
      volume: Math.floor(this.prng.nextRange(100, 1000)),
      turnover: Math.floor(this.prng.nextRange(500000, 5000000)),
      open_interest: 45000,
      bid_price_1: bid1,
      bid_volume_1: Math.floor(this.prng.nextRange(5, 50)),
      ask_price_1: ask1,
      ask_volume_1: Math.floor(this.prng.nextRange(5, 50)),
      bid_depth: [
        { price: bid1, volume: Math.floor(this.prng.nextRange(5, 50)) },
        { price: Number((bid1 - priceTick).toFixed(decimals)), volume: Math.floor(this.prng.nextRange(5, 50)) },
        { price: Number((bid1 - priceTick * 2).toFixed(decimals)), volume: Math.floor(this.prng.nextRange(5, 50)) },
        { price: Number((bid1 - priceTick * 3).toFixed(decimals)), volume: Math.floor(this.prng.nextRange(5, 50)) },
        { price: Number((bid1 - priceTick * 4).toFixed(decimals)), volume: Math.floor(this.prng.nextRange(5, 50)) },
      ],
      ask_depth: [
        { price: ask1, volume: Math.floor(this.prng.nextRange(5, 50)) },
        { price: Number((ask1 + priceTick).toFixed(decimals)), volume: Math.floor(this.prng.nextRange(5, 50)) },
        { price: Number((ask1 + priceTick * 2).toFixed(decimals)), volume: Math.floor(this.prng.nextRange(5, 50)) },
        { price: Number((ask1 + priceTick * 3).toFixed(decimals)), volume: Math.floor(this.prng.nextRange(5, 50)) },
        { price: Number((ask1 + priceTick * 4).toFixed(decimals)), volume: Math.floor(this.prng.nextRange(5, 50)) },
      ],
      source: 'demo_fixture',
      is_stale: this.isStale,
    };

    return tick;
  }

  public generateHistoricalBars(symbol: string, count: number, interval: string = '1m'): Bar[] {
    const bars: Bar[] = [];
    const currentPrice = this.instrumentPrices.get(symbol) ?? 3500.0;
    const intervalMinutes = interval === '5m' ? 5 : interval === '15m' ? 15 : interval === '1d' ? 240 : 1;

    const inst = DEMO_INSTRUMENTS.find((i) => i.symbol === symbol);
    const priceTick = inst?.price_tick ?? 0.2;
    const decimals = priceTick < 0.01 ? 3 : priceTick < 0.1 ? 2 : 1;
    const exCode = symbol.split('.')[1] ?? 'CFFEX';
    const spec = getExchangeSpec(exCode);

    // Natural intraday wave + realistic candle volatility
    const swing = Math.max(priceTick * 6, currentPrice * 0.0012);
    const barNoise = Math.max(priceTick * 2, currentPrice * 0.0004);

    const prices: number[] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1 || 1);
      const wave = (Math.sin(t * Math.PI * 3) * 0.6 + Math.cos(t * Math.PI * 5) * 0.4 - Math.cos(Math.PI * 5) * 0.4) * swing * (1 - t * 0.1);
      const noise = (this.prng.next() - 0.5) * barNoise * 2 * (1 - t * 0.3);
      const p = currentPrice + wave + noise;
      prices.push(Number(p.toFixed(decimals)));
    }
    // Guarantee final bar close matches currentPrice exactly
    prices[count - 1] = currentPrice;

    let startTime = new Date(this.currentTime.getTime() - count * intervalMinutes * 60 * 1000);

    for (let i = 0; i < count; i++) {
      const barStart = new Date(startTime);
      const barEnd = new Date(startTime.getTime() + intervalMinutes * 60 * 1000);
      startTime = barEnd;

      const close = prices[i];
      const open = i === 0 ? Number((close - (this.prng.next() - 0.5) * barNoise).toFixed(decimals)) : prices[i - 1];
      const maxOC = Math.max(open, close);
      const minOC = Math.min(open, close);
      const upperShadow = Number(((this.prng.next() * 0.6 + 0.1) * barNoise).toFixed(decimals));
      const lowerShadow = Number(((this.prng.next() * 0.6 + 0.1) * barNoise).toFixed(decimals));
      const high = Number((maxOC + upperShadow).toFixed(decimals));
      const low = Number((minOC - lowerShadow).toFixed(decimals));
      const volume = Math.floor(this.prng.nextRange(800, 4500));
      const turnover = Math.floor(volume * close * 100);

      bars.push({
        symbol,
        gateway_symbol: symbol.split('.')[0] ?? symbol,
        interval,
        open,
        high,
        low,
        close,
        volume,
        turnover,
        bar_start: barStart.toISOString(),
        bar_end: barEnd.toISOString(),
        timezone: spec?.timezone ?? 'Asia/Shanghai',
        adjustment: 'NONE' as BarAdjustment,
        source: 'demo_fixture',
        is_final: true,
      });
    }

    return bars;
  }
}
