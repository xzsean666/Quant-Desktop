import { describe, it, expect, beforeEach } from 'vitest';
import {
  InMemorySecretVault,
  LocalEncryptedSecretVault,
  maskSecretValue,
  ConnectionManager,
  ManifestFormService,
  TestConnectionUseCase,
  ActionConfirmationGuard,
  type GatewayManifest,
} from '@quant/trading';

describe('Phase 2: Connection & Secret Vault (DTASK-008 to DTASK-012)', () => {
  const sampleManifest: GatewayManifest = {
    id: 'ctp',
    displayName: 'CTP 国内期货',
    category: 'futures',
    markets: ['CFFEX', 'SHFE'],
    packageName: 'vnpy_ctp',
    packageVersionRange: '>=6.7.0',
    fields: [
      { key: 'user_id', label: '账号', kind: 'text', required: true, secret: false },
      { key: 'password', label: '密码', kind: 'password', required: true, secret: true },
      { key: 'broker_id', label: '经纪商代码', kind: 'text', required: true, secret: false },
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

  describe('DTASK-008: Secret Vault & Encryption at Rest', () => {
    it('encrypts and decrypts secrets accurately using AES-256-GCM', async () => {
      const vault = new LocalEncryptedSecretVault('super-secret-local-master-key');
      await vault.setSecret('test_key', 'MyPlainTextSecret123');

      expect(await vault.hasSecret('test_key')).toBe(true);
      const decrypted = await vault.getSecret('test_key');
      expect(decrypted).toBe('MyPlainTextSecret123');

      await vault.deleteSecret('test_key');
      expect(await vault.hasSecret('test_key')).toBe(false);
      expect(await vault.getSecret('test_key')).toBeNull();
    });

    it('correctly masks secrets for UI presentation without revealing raw secret', () => {
      expect(maskSecretValue('1234567890')).toBe('****7890');
      expect(maskSecretValue('abc')).toBe('****');
      expect(maskSecretValue('')).toBe('');
    });
  });

  describe('DTASK-009: Connection Drafts & Single Active Constraint', () => {
    let vault: InMemorySecretVault;
    let manager: ConnectionManager;

    beforeEach(() => {
      vault = new InMemorySecretVault();
      manager = new ConnectionManager(vault);
    });

    it('creates draft connection and stores secrets in vault under prefix', async () => {
      const conn = await manager.createConnection({
        name: 'SimNow Test CTP',
        gateway_id: 'ctp',
        mode: 'LIVE',
        config: { user_id: '123456', broker_id: '9999' },
        secrets: { password: 'SecretPassword123' },
      });

      expect(conn.status).toBe('DRAFT');
      expect(conn.is_active).toBe(false);
      expect(conn.secret_keys).toContain('password');

      const savedSecret = await vault.getSecret(`${conn.id}_password`);
      expect(savedSecret).toBe('SecretPassword123');
    });

    it('enforces single active connection constraint: activating conn B deactivates conn A', async () => {
      const connA = await manager.createConnection({
        name: 'Conn A',
        gateway_id: 'ctp',
        mode: 'LIVE',
      });

      const connB = await manager.createConnection({
        name: 'Conn B',
        gateway_id: 'ctp',
        mode: 'LIVE',
      });

      await manager.setActiveConnection(connA.id);
      expect(manager.getActiveConnection()?.id).toBe(connA.id);

      await manager.setActiveConnection(connB.id);
      expect(manager.getActiveConnection()?.id).toBe(connB.id);
      expect(manager.getConnection(connA.id)?.is_active).toBe(false);
      expect(manager.getConnection(connA.id)?.status).toBe('DISCONNECTED');
    });

    it('deletes connection and cleans up associated secrets', async () => {
      const conn = await manager.createConnection({
        name: 'To Delete',
        gateway_id: 'ctp',
        mode: 'LIVE',
        secrets: { password: 'Pass' },
      });

      await manager.deleteConnection(conn.id);
      expect(manager.getConnection(conn.id)).toBeUndefined();
      expect(await vault.hasSecret(`${conn.id}_password`)).toBe(false);
    });
  });

  describe('DTASK-010: Manifest-Driven Form Handling', () => {
    it('splits raw form submissions into public config and secret vault payload', () => {
      const rawForm = {
        user_id: '888888',
        broker_id: '9999',
        password: 'SuperSecretPassword',
      };

      const result = ManifestFormService.processFormSubmission(sampleManifest, rawForm);
      expect(result.publicConfig).toEqual({
        user_id: '888888',
        broker_id: '9999',
      });
      expect(result.secrets).toEqual({
        password: 'SuperSecretPassword',
      });
      expect(result.maskedSummary.password).toBe('****word');
    });
  });

  describe('DTASK-011: Test Connection & Capability Probe', () => {
    it('performs 4-channel probe and returns latency and redacted account identifier without saving order', async () => {
      const probeUseCase = new TestConnectionUseCase();
      const result = await probeUseCase.execute({
        manifest: sampleManifest,
        config: { user_id: '12345678', broker_id: '9999' },
        secrets: { password: 'pass' },
      });

      expect(result.gateway_id).toBe('ctp');
      expect(result.overall_status).toBe('CONNECTED');
      expect(result.channels.transport.state).toBe('HEALTHY');
      expect(result.channels.market_data.state).toBe('HEALTHY');
      expect(result.channels.trading.state).toBe('HEALTHY');
      expect(result.redacted_account_id).toBe('****5678');
      expect(result.latency_ms).toBeGreaterThanOrEqual(0);
    });
  });

  describe('DTASK-012: Live Action Confirmation Guard', () => {
    it('validates matching confirmation text and rejects mismatch', () => {
      expect(
        ActionConfirmationGuard.verifyConfirmation({
          actionType: 'ENABLE_LIVE_CONNECTION',
          targetId: 'conn_1',
          expectedConfirmationText: 'SimNow Live',
          providedConfirmationText: 'SimNow Live',
        }),
      ).toBe(true);

      expect(() =>
        ActionConfirmationGuard.verifyConfirmation({
          actionType: 'ENABLE_LIVE_CONNECTION',
          targetId: 'conn_1',
          expectedConfirmationText: 'SimNow Live',
          providedConfirmationText: 'Wrong Text',
        }),
      ).toThrowError(/Confirmation mismatch/);

      expect(() =>
        ActionConfirmationGuard.verifyConfirmation({
          actionType: 'ENABLE_LIVE_CONNECTION',
          targetId: 'conn_1',
          expectedConfirmationText: 'SimNow Live',
          providedConfirmationText: '',
        }),
      ).toThrowError(/Explicit user confirmation required/);
    });
  });
});
