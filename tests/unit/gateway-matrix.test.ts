import { describe, it, expect } from 'vitest';
import {
  GATEWAY_MANIFEST_REGISTRY,
  getGatewayManifest,
  listAllGatewayManifests,
  GatewayManifest,
  TestConnectionUseCase,
} from '@quant/trading';

describe('TEST-018 ~ TEST-020: Gateway 合约、Manifest 矩阵与负向测试', () => {
  const all13Gateways = [
    'demo',
    'ctp',
    'xtp',
    'tts',
    'mini',
    'sopt',
    'femas',
    'esunny',
    'tora',
    'ib',
    'rqdata',
    'xt',
    'rpc',
  ];

  it('TEST-018: 覆盖全部 13 类 Manifest Schema 规范与元数据完整性', () => {
    const allManifests = listAllGatewayManifests();
    expect(allManifests.length).toBeGreaterThanOrEqual(13);

    for (const gid of all13Gateways) {
      const manifest = getGatewayManifest(gid);
      expect(manifest, `Gateway ${gid} manifest should exist`).toBeDefined();
      if (!manifest) continue;

      expect(manifest.id).toBe(gid);
      expect(manifest.displayName).toBeTruthy();
      expect(manifest.category).toBeDefined();
      expect(manifest.packageName).toBeTruthy();
      expect(manifest.packageVersionRange).toBeTruthy();
      expect(manifest.timezone).toBeTruthy();
      expect(manifest.docsUrl).toBeTruthy();
      expect(Array.isArray(manifest.fields)).toBe(true);
      expect(manifest.fields.length).toBeGreaterThan(0);
      expect(manifest.capabilities).toBeDefined();
    }
  });

  it('TEST-018 Negative Matrix: 验证纯数据服务 (rqdata, xt) 禁止作为交易柜台下单', () => {
    const rqdata = getGatewayManifest('rqdata')!;
    expect(rqdata).toBeDefined();
    expect(rqdata.category).toBe('data');
    expect(rqdata.capabilities.historicalBars).toBe(true);
    expect(rqdata.capabilities.order).toBe(false);
    expect(rqdata.capabilities.cancel).toBe(false);
    expect(rqdata.capabilities.account).toBe(false);
    expect(rqdata.capabilities.positions).toBe(false);

    const xt = getGatewayManifest('xt')!;
    expect(xt).toBeDefined();
    expect(xt.category).toBe('data');
    expect(xt.capabilities.historicalBars).toBe(true);
    expect(xt.capabilities.order).toBe(false);
    expect(xt.capabilities.account).toBe(false);
  });

  it('TEST-019: 交易 Gateway Mock Lifecycle Matrix (CTP, XTP, TTS, Mini, SOPT, FEMAS, Esunny, TORA, IB, RPC)', async () => {
    const tradingGateways = ['ctp', 'xtp', 'tts', 'mini', 'sopt', 'femas', 'esunny', 'tora', 'ib', 'rpc'];
    const testUseCase = new TestConnectionUseCase();

    for (const gid of tradingGateways) {
      const manifest = getGatewayManifest(gid)!;
      expect(manifest).toBeDefined();
      expect(manifest.capabilities.order).toBe(true);

      // 执行四通道测试探测
      const probeResult = await testUseCase.execute({
        manifest,
        config: { td_address: '127.0.0.1:41205', md_address: '127.0.0.1:41213' },
        secrets: { user_id: 'TEST_USER', password: 'TEST_PASSWORD' },
      });

      expect(probeResult.channels.transport.state).toBe('HEALTHY');
      expect(probeResult.channels.market_data.state).toBe('HEALTHY');
      expect(probeResult.channels.trading.state).toBe('HEALTHY');
      expect(probeResult.channels.account.state).toBe('HEALTHY');
      expect(probeResult.latency_ms).toBeGreaterThanOrEqual(0);
    }
  });

  it('TEST-020: 跨进程服务 RPC 与数据服务负向异常处理', async () => {
    const rpcManifest = getGatewayManifest('rpc')!;
    expect(rpcManifest).toBeDefined();
    expect(rpcManifest.category).toBe('service');

    const testUseCase = new TestConnectionUseCase();
    const probeResult = await testUseCase.execute({
      manifest: rpcManifest,
      config: { req_address: 'tcp://127.0.0.1:20101', sub_address: 'tcp://127.0.0.1:20102' },
      secrets: {},
    });

    expect(probeResult.channels.transport.state).toBe('HEALTHY');
  });
});
