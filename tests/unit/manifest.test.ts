import { describe, it, expect } from 'vitest';
import {
  GatewayManifestSchema,
  CapabilityProbeResultSchema,
  redactConfigSecrets,
  validateGatewayConfig,
  type GatewayManifest,
} from '@quant/trading';

describe('DTASK-003: GatewayManifest and Capability Probe Contracts', () => {
  const sampleCtpManifest: GatewayManifest = {
    id: 'ctp',
    displayName: 'CTP 国内期货',
    category: 'futures',
    markets: ['CFFEX', 'SHFE', 'DCE', 'CZCE', 'INE', 'GFEX'],
    packageName: 'vnpy_ctp',
    packageVersionRange: '>=6.7.0',
    fields: [
      { key: 'user_id', label: '账号', kind: 'text', required: true, secret: false },
      { key: 'password', label: '密码', kind: 'password', required: true, secret: true },
      { key: 'broker_id', label: '经纪商代码', kind: 'text', required: true, secret: false },
      { key: 'md_address', label: '行情前置地址', kind: 'text', required: true, secret: false },
      { key: 'td_address', label: '交易前置地址', kind: 'text', required: true, secret: false },
      { key: 'app_id', label: 'AppID', kind: 'text', required: true, secret: false },
      { key: 'auth_code', label: '授权码', kind: 'password', required: true, secret: true },
    ],
    capabilities: {
      tick: true,
      historicalBars: false,
      order: true,
      cancel: true,
      account: true,
      positions: true,
      simulated: false,
    },
    timezone: 'Asia/Shanghai',
    docsUrl: 'https://www.vnpy.com/docs/cn/gateway.html#ctp',
  };

  it('validates a correct GatewayManifest', () => {
    expect(GatewayManifestSchema.parse(sampleCtpManifest)).toEqual(sampleCtpManifest);
  });

  it('rejects invalid manifest with missing required properties or invalid docsUrl', () => {
    expect(() =>
      GatewayManifestSchema.parse({
        ...sampleCtpManifest,
        docsUrl: 'invalid-url',
      }),
    ).toThrow();
  });

  it('redacts secret fields and preserves non-secret fields', () => {
    const rawConfig = {
      user_id: '123456',
      password: 'MySuperSecretPassword123',
      broker_id: '9999',
      md_address: 'tcp://180.168.146.187:10131',
      td_address: 'tcp://180.168.146.187:10130',
      app_id: 'client_desktop_v1',
      auth_code: 'AUTH_CODE_SECRET_ABC',
    };

    const redacted = redactConfigSecrets(sampleCtpManifest, rawConfig);
    expect(redacted.user_id).toBe('123456');
    expect(redacted.broker_id).toBe('9999');
    expect(redacted.password).toBe('****d123');
    expect(redacted.auth_code).toBe('****_ABC');
    expect(JSON.stringify(redacted)).not.toContain('MySuperSecretPassword123');
    expect(JSON.stringify(redacted)).not.toContain('AUTH_CODE_SECRET_ABC');
  });

  it('validates gateway configuration and rejects unknown or missing fields', () => {
    const validConfig = {
      user_id: '123456',
      password: 'MyPassword',
      broker_id: '9999',
      md_address: 'tcp://127.0.0.1:10001',
      td_address: 'tcp://127.0.0.1:10002',
      app_id: 'client',
      auth_code: 'auth_code_val',
    };

    const validResult = validateGatewayConfig(sampleCtpManifest, validConfig);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toHaveLength(0);

    // Missing required field
    const missingResult = validateGatewayConfig(sampleCtpManifest, {
      ...validConfig,
      user_id: '',
    });
    expect(missingResult.valid).toBe(false);
    expect(missingResult.errors.some((e) => e.field === 'user_id')).toBe(true);

    // Unknown field rejected
    const unknownResult = validateGatewayConfig(sampleCtpManifest, {
      ...validConfig,
      unknown_field: 'danger',
    });
    expect(unknownResult.valid).toBe(false);
    expect(unknownResult.errors.some((e) => e.field === 'unknown_field')).toBe(true);
  });

  it('validates CapabilityProbeResult schema with subchannels and diagnostics', () => {
    const nowUtc = new Date().toISOString();
    const probe: CapabilityProbeResultSchema['_type'] = {
      gateway_id: 'ctp',
      overall_status: 'CONNECTED',
      channels: {
        transport: { state: 'HEALTHY', last_updated_at: nowUtc, latency_ms: 10 },
        market_data: { state: 'HEALTHY', last_updated_at: nowUtc, latency_ms: 12 },
        trading: { state: 'HEALTHY', last_updated_at: nowUtc, latency_ms: 18 },
        account: { state: 'HEALTHY', last_updated_at: nowUtc, latency_ms: 25 },
      },
      latency_ms: 18,
      redacted_account_id: 'CTP_****8888',
      detected_capabilities: {
        tick: true,
        historicalBars: false,
        order: true,
        cancel: true,
        account: true,
        positions: true,
        simulated: false,
      },
      probed_at: nowUtc,
      diagnostics: [
        { level: 'INFO', message: 'CTP Front connection established', timestamp: nowUtc },
      ],
    };

    expect(CapabilityProbeResultSchema.parse(probe)).toEqual(probe);
  });
});
