import { describe, it, expect } from 'vitest';
import {
  listAllExchangeSpecs,
  getExchangeSpec,
  getAllConfiguredInstruments,
  ExchangeCode,
  ALL_EXCHANGE_SPECS,
} from '@quant/trading';

describe('Exchange Registry & Multi-Market Configuration Verification', () => {
  const expectedExchanges: ExchangeCode[] = [
    'CFFEX',
    'SHFE',
    'INE',
    'DCE',
    'CZCE',
    'GFEX',
    'SSE',
    'SZSE',
    'BSE',
    'HKEX',
    'CME',
    'CBOT',
    'NYMEX',
    'COMEX',
    'EUREX',
    'ICE',
  ];

  it('覆盖全部 16 个主要交易所并包含完整元数据', () => {
    const allSpecs = listAllExchangeSpecs();
    expect(allSpecs.length).toBe(16);

    for (const code of expectedExchanges) {
      const spec = getExchangeSpec(code);
      expect(spec, `Exchange ${code} specification should exist`).toBeDefined();
      if (!spec) continue;

      expect(spec.code).toBe(code);
      expect(spec.nameCn).toBeTruthy();
      expect(spec.nameEn).toBeTruthy();
      expect(spec.country).toBeTruthy();
      expect(spec.currency).toBeTruthy();
      expect(spec.timezone).toBeTruthy();
      expect(spec.assetTypes.length).toBeGreaterThan(0);
      expect(spec.tradingSessions.length).toBeGreaterThan(0);
      expect(spec.priceLimitDescription).toBeTruthy();
      expect(spec.typicalInstruments.length).toBeGreaterThan(0);
    }
  });

  it('验证平仓规则 (Offset Rules) 差异与交易所特性一致', () => {
    // 上期所 (SHFE) 与上期能源 (INE) 必须严格区分平今平昨
    const shfe = getExchangeSpec('SHFE')!;
    const ine = getExchangeSpec('INE')!;
    expect(shfe.offsetRule).toBe('SPLIT_TODAY_YEST');
    expect(ine.offsetRule).toBe('SPLIT_TODAY_YEST');

    // 中金所 (CFFEX)、大商所 (DCE)、郑商所 (CZCE)、广期所 (GFEX) 为通用平仓
    const cffex = getExchangeSpec('CFFEX')!;
    const dce = getExchangeSpec('DCE')!;
    const czce = getExchangeSpec('CZCE')!;
    const gfex = getExchangeSpec('GFEX')!;
    expect(cffex.offsetRule).toBe('GENERIC_CLOSE');
    expect(dce.offsetRule).toBe('GENERIC_CLOSE');
    expect(czce.offsetRule).toBe('GENERIC_CLOSE');
    expect(gfex.offsetRule).toBe('GENERIC_CLOSE');

    // 上交所 (SSE)、深交所 (SZSE)、北交所 (BSE) 现货买卖无需平仓
    const sse = getExchangeSpec('SSE')!;
    const szse = getExchangeSpec('SZSE')!;
    const bse = getExchangeSpec('BSE')!;
    expect(sse.offsetRule).toBe('NOT_APPLICABLE');
    expect(szse.offsetRule).toBe('NOT_APPLICABLE');
    expect(bse.offsetRule).toBe('NOT_APPLICABLE');
  });

  it('验证结算交收规则 (T+0 vs T+1 vs T+2)', () => {
    expect(getExchangeSpec('SSE')!.settlementRule).toBe('T+1');
    expect(getExchangeSpec('SZSE')!.settlementRule).toBe('T+1');
    expect(getExchangeSpec('BSE')!.settlementRule).toBe('T+1');

    expect(getExchangeSpec('CFFEX')!.settlementRule).toBe('T+0');
    expect(getExchangeSpec('SHFE')!.settlementRule).toBe('T+0');
    expect(getExchangeSpec('CME')!.settlementRule).toBe('T+0');
    expect(getExchangeSpec('HKEX')!.settlementRule).toBe('T+0');
  });

  it('验证多时区配置 (Asia/Shanghai, Asia/Hong_Kong, America/Chicago, America/New_York, Europe/Berlin)', () => {
    expect(getExchangeSpec('CFFEX')!.timezone).toBe('Asia/Shanghai');
    expect(getExchangeSpec('HKEX')!.timezone).toBe('Asia/Hong_Kong');
    expect(getExchangeSpec('CME')!.timezone).toBe('America/Chicago');
    expect(getExchangeSpec('NYMEX')!.timezone).toBe('America/New_York');
    expect(getExchangeSpec('EUREX')!.timezone).toBe('Europe/Berlin');
  });

  it('验证配置标的清单生成与乘数合规性', () => {
    const allInstruments = getAllConfiguredInstruments();
    expect(allInstruments.length).toBeGreaterThanOrEqual(25);

    // 沪深300股指期货乘数 300
    const ifInst = allInstruments.find((i) => i.symbol === 'IF2406.CFFEX');
    expect(ifInst).toBeDefined();
    expect(ifInst?.multiplier).toBe(300);
    expect(ifInst?.price_tick).toBe(0.2);

    // 螺纹钢乘数 10
    const rbInst = allInstruments.find((i) => i.symbol === 'RB2410.SHFE');
    expect(rbInst).toBeDefined();
    expect(rbInst?.multiplier).toBe(10);
    expect(rbInst?.price_tick).toBe(1.0);

    // 原油期货乘数 1000
    const scInst = allInstruments.find((i) => i.symbol === 'SC2408.INE');
    expect(scInst).toBeDefined();
    expect(scInst?.multiplier).toBe(1000);

    // 茅台现货乘数 1
    const moutai = allInstruments.find((i) => i.symbol === '600519.SSE');
    expect(moutai).toBeDefined();
    expect(moutai?.multiplier).toBe(1);
    expect(moutai?.min_volume).toBe(100);
  });
});
