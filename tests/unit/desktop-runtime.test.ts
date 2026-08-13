import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import {
  EngineProfileSchema,
  VnpyGatewayManifestSchema,
  VnpyGatewayConfigSchema,
  RuntimeManifestSchema,
  validateEngineProfileSecurity,
  sanitizeGatewayConfigForExport,
  formatCommand,
  parseEngineMessage,
  ManifestVerifier,
  StrategyArtifactService,
  UserDataPaths,
  DesktopSecretVault,
} from '@quant/desktop-runtime';

describe('Desktop Runtime Package', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quant-desktop-test-'));
  });

  afterEach(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  describe('EngineProfile & Manifest Schemas', () => {
    it('validates a correct DEMO_VNPY profile and rejects live secret leaks', () => {
      const demoProfile = EngineProfileSchema.parse({
        mode: 'DEMO_VNPY',
        demo_provider: 'PAPER_LOCAL',
        allow_network: false,
        allow_live_secrets: false,
      });
      expect(demoProfile.mode).toBe('DEMO_VNPY');

      const securityCheck = validateEngineProfileSecurity(demoProfile);
      expect(securityCheck.valid).toBe(true);

      const invalidDemo = {
        mode: 'DEMO_VNPY' as const,
        demo_provider: 'PAPER_LOCAL' as const,
        allow_network: false,
        allow_live_secrets: true,
      };
      const badSecurity = validateEngineProfileSecurity(invalidDemo);
      expect(badSecurity.valid).toBe(false);
      expect(badSecurity.error).toContain('strictly forbidden');
    });

    it('validates VnpyGatewayManifest schema and sanitizes secrets on config export', () => {
      const manifest = VnpyGatewayManifestSchema.parse({
        gateway_id: 'ctp',
        display_name: 'CTP (上期技术)',
        package_name: 'vnpy_ctp',
        package_version: '6.7.7.0',
        engine_version: '3.9.2',
        category: 'trading',
        markets: ['SHFE', 'DCE', 'CZCE', 'CFFEX', 'INE', 'GFEX'],
        environments: ['DEMO', 'LIVE'],
        fields: [
          { key: 'user_id', label: 'User ID', kind: 'text', required: true, secret: false, allowed_in: ['DEMO', 'LIVE'] },
          { key: 'password', label: 'Password', kind: 'password', required: true, secret: true, allowed_in: ['DEMO', 'LIVE'] },
          { key: 'auth_code', label: 'Auth Code', kind: 'password', required: false, secret: true, allowed_in: ['LIVE'] },
        ],
        endpoints: [
          { name: 'SimNow 7x24 Day', host: '180.168.146.187', port: 10130, environment: 'DEMO' },
        ],
        capabilities: {
          tick: true,
          historical_bars: false,
          order: true,
          cancel: true,
          account: true,
          positions: true,
          simulated: false,
        },
      });

      expect(manifest.gateway_id).toBe('ctp');

      const config = VnpyGatewayConfigSchema.parse({
        config_id: 'cfg_ctp_01',
        gateway_id: 'ctp',
        manifest_version: '6.7.7.0',
        engine_version: '3.9.2',
        environment: 'DEMO',
        account_alias: 'CTP Test Account',
        fields: {
          user_id: '999888',
          password: 'superSecretPassword123',
          auth_code: 'authSecret99',
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      const sanitized = sanitizeGatewayConfigForExport(manifest, config);
      expect(sanitized.fields.user_id).toBe('999888');
      expect(sanitized.fields.password).toBe('****d123');
      expect(sanitized.fields.auth_code).toBe('****et99');
    });
  });

  describe('IPC JSONL Message Protocol', () => {
    it('formats command and parses engine response line', () => {
      const cmdString = formatCommand({
        request_id: 'req_123',
        command: 'health',
        timestamp: new Date().toISOString(),
        payload: {},
      });

      expect(cmdString.endsWith('\n')).toBe(true);

      const responseLine = JSON.stringify({
        type: 'hello',
        protocol_version: '1.0.0',
        occurred_at: new Date().toISOString(),
        mode: 'NONE',
        payload: {
          protocol_version: '1.0.0',
          runtime_id: 'python-vnpy-win-x64-3.9.2',
          python_version: '3.10.11',
          vnpy_version: '3.9.2',
          gateway_ids: ['ctp', 'tts', 'xtp'],
          strategy_apps: ['vnpy_ctastrategy'],
          backtest_apps: ['vnpy_ctabacktester'],
          capabilities: { live_trading: true, paper_trading: true },
        },
      });

      const parsedMsg = parseEngineMessage(responseLine);
      expect(parsedMsg.type).toBe('hello');
      expect(parsedMsg.payload.vnpy_version).toBe('3.9.2');
    });
  });

  describe('ManifestVerifier & File Hash Integrity', () => {
    it('verifies runtime directory against manifest sha256 checksums', () => {
      const mockFile1 = path.join(tempDir, 'python.exe');
      const mockFile2 = path.join(tempDir, 'engine.py');

      fs.writeFileSync(mockFile1, 'mock binary content for python.exe');
      fs.writeFileSync(mockFile2, 'print("quant engine started")');

      const hash1 = ManifestVerifier.hashFile(mockFile1);
      const hash2 = ManifestVerifier.hashFile(mockFile2);

      const manifest = RuntimeManifestSchema.parse({
        runtime_id: 'python-vnpy-win-x64-test',
        python_version: '3.10.11',
        vnpy_version: '3.9.2',
        gateway_packages: [{ name: 'vnpy_ctp', version: '6.7.7.0' }],
        strategy_apps: ['vnpy_ctastrategy'],
        backtest_apps: ['vnpy_ctabacktester'],
        architecture: 'win-x64',
        files_sha256: {
          'python.exe': hash1,
          'engine.py': hash2,
        },
      });

      const verification = ManifestVerifier.verifyRuntimeDirectory(tempDir, manifest);
      expect(verification.valid).toBe(true);
      expect(verification.checked_files_count).toBe(2);
      expect(verification.missing_files.length).toBe(0);
      expect(verification.mismatched_files.length).toBe(0);

      // Test corruption detection
      fs.writeFileSync(mockFile2, 'tampered content');
      const badVerification = ManifestVerifier.verifyRuntimeDirectory(tempDir, manifest);
      expect(badVerification.valid).toBe(false);
      expect(badVerification.mismatched_files.length).toBe(1);
      expect(badVerification.mismatched_files[0].file).toBe('engine.py');
    });
  });

  describe('StrategyArtifactService', () => {
    it('creates and verifies Python CTA strategy artifacts', () => {
      const sourceCode = `
from vnpy_ctastrategy import CtaTemplate, BarData

class TestAtrRsiStrategy(CtaTemplate):
    author = "Quant Test"
    atr_length = 20
    rsi_length = 14
    parameters = ["atr_length", "rsi_length"]
    variables = []
`;
      const artifact = StrategyArtifactService.createArtifact({
        strategy_id: 'strat_test_01',
        name: 'ATR RSI Strategy',
        class_name: 'TestAtrRsiStrategy',
        file_name: 'test_atr_rsi.py',
        source_code: sourceCode,
        parameters: { atr_length: 20, rsi_length: 14 },
      });

      expect(artifact.file_name).toBe('test_atr_rsi.py');
      expect(artifact.is_verified).toBe(true);
      expect(StrategyArtifactService.verifyArtifactIntegrity(artifact)).toBe(true);

      // Test tampering detection
      artifact.source_code = sourceCode + '\n# Modified';
      expect(StrategyArtifactService.verifyArtifactIntegrity(artifact)).toBe(false);
    });
  });

  describe('UserDataPaths and DesktopSecretVault', () => {
    it('creates directories and encrypts/decrypts gateway secrets safely', () => {
      const layout = UserDataPaths.ensureDirectoriesExist(tempDir);
      expect(fs.existsSync(layout.dataDir)).toBe(true);
      expect(fs.existsSync(layout.secretsDir)).toBe(true);

      const vault = new DesktopSecretVault(layout.secretsDir);
      const secretRef = 'sec_ref_001';

      const metadata = vault.storeSecret(secretRef, 'ctp', 'Main CTP', {
        password: 'mySuperSecretPassword123',
        auth_code: 'authCodeXYZ',
      });

      expect(metadata.masked_key).toBe('****d123');
      expect(metadata.account_alias).toBe('Main CTP');

      // Safe metadata check
      const readMeta = vault.getMetadata(secretRef);
      expect(readMeta?.masked_key).toBe('****d123');

      // Secret retrieval check
      const retrieved = vault.getSecret(secretRef);
      expect(retrieved?.password).toBe('mySuperSecretPassword123');
      expect(retrieved?.auth_code).toBe('authCodeXYZ');

      // Delete check
      const deleted = vault.deleteSecret(secretRef);
      expect(deleted).toBe(true);
      expect(vault.getSecret(secretRef)).toBeNull();
    });
  });
});
