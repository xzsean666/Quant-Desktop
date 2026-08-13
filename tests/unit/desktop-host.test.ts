import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as path from 'node:path';
import * as fs from 'node:fs';
import * as os from 'node:os';
import {
  UserDataPaths,
  DesktopSecretVault,
  StrategyArtifactService,
  ENGINE_PROTOCOL_VERSION,
} from '@quant/desktop-runtime';
import { AppLifecycleManager } from '../../apps/desktop/src/lifecycle';
import { NextServerLauncher } from '../../apps/desktop/src/next-server';

describe('Electron Desktop Host & Runtime Infrastructure', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quant-desktop-host-test-'));
  });

  afterEach(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  describe('AppLifecycleManager State Machine', () => {
    it('manages lifecycle state transitions and hooks correctly', async () => {
      const lifecycle = new AppLifecycleManager();
      expect(lifecycle.getState()).toBe('UNINITIALIZED');

      lifecycle.setStarting();
      expect(lifecycle.getState()).toBe('STARTING');

      lifecycle.setComponentStatus('pythonEngine', 'READY');
      lifecycle.setComponentStatus('nextServer', 'READY');
      lifecycle.setComponentStatus('storage', 'READY');

      lifecycle.setReady();
      expect(lifecycle.getState()).toBe('READY');

      const diag = lifecycle.getDiagnostics();
      expect(diag.state).toBe('READY');
      expect(diag.components.pythonEngine).toBe('READY');
      expect(diag.components.nextServer).toBe('READY');

      let teardownCalled = false;
      lifecycle.registerTeardownHook(async () => {
        teardownCalled = true;
      });

      await lifecycle.shutdown();
      expect(lifecycle.getState()).toBe('CLOSED');
      expect(teardownCalled).toBe(true);
    });

    it('handles unexpected startup errors with diagnostics and transitions to FAILED', async () => {
      const lifecycle = new AppLifecycleManager();
      lifecycle.setStarting();

      const testError = new Error('Database connection timeout');
      await lifecycle.shutdown(testError);

      expect(lifecycle.getState()).toBe('FAILED');
      const diag = lifecycle.getDiagnostics();
      expect(diag.error).toContain('Database connection timeout');
    });
  });

  describe('NextServerLauncher', () => {
    it('initializes with configuration and handles stop cleanly', async () => {
      const launcher = new NextServerLauncher({
        isDev: true,
        appDir: path.resolve(__dirname, '../../apps/web'),
        preferredPort: 3200,
      });

      expect(launcher.isRunning()).toBe(false);
      expect(launcher.getPort()).toBe(3200);

      await launcher.stop();
      expect(launcher.isRunning()).toBe(false);
    });
  });

  describe('Desktop Secret Vault & Security Boundary', () => {
    it('encrypts secrets locally with AES-256-GCM and never exposes plain text in metadata', () => {
      const vault = new DesktopSecretVault(tempDir);

      const meta = vault.storeSecret('sec_001', 'ctp', '实盘中信期货账户', {
        password: 'SuperSecretPassword1234',
        auth_code: 'AUTH9999',
      });

      expect(meta.secret_ref).toBe('sec_001');
      expect(meta.gateway_id).toBe('ctp');
      expect(meta.account_alias).toBe('实盘中信期货账户');
      expect(meta.masked_key).toContain('1234');
      expect(meta.masked_key).not.toContain('SuperSecretPassword');

      // Internal retrieval works only on local vault instance
      const raw = vault.getSecret('sec_001');
      expect(raw?.password).toBe('SuperSecretPassword1234');
      expect(raw?.auth_code).toBe('AUTH9999');

      // Listing metadata returns sanitized list
      const list = vault.listMetadata();
      expect(list.length).toBe(1);
      expect(list[0].secret_ref).toBe('sec_001');

      // Delete secret
      const deleted = vault.deleteSecret('sec_001');
      expect(deleted).toBe(true);
      expect(vault.getSecret('sec_001')).toBeNull();
    });
  });

  describe('StrategyArtifactService', () => {
    it('packages Python CTA strategy files with SHA-256 validation', () => {
      const pythonCode = `
from vnpy_ctastrategy import CtaTemplate

class SimpleMovingAverage(CtaTemplate):
    fast_window = 10
    slow_window = 20

    def on_init(self):
        self.write_log("Strategy Initialized")
`;
      const artifact = StrategyArtifactService.createArtifact({
        strategy_id: 'strat_sma_01',
        name: 'SimpleMovingAverage',
        class_name: 'SimpleMovingAverage',
        file_name: 'strategy_strat_sma_01.py',
        source_code: pythonCode,
        parameters: { fast_window: 10, slow_window: 20 },
      });

      expect(artifact.strategy_id).toBe('strat_sma_01');
      expect(artifact.class_name).toBe('SimpleMovingAverage');
      expect(artifact.source_hash.length).toBe(64);
      expect(artifact.file_name).toBe('strategy_strat_sma_01.py');

      const isValid = StrategyArtifactService.verifyArtifactIntegrity(artifact);
      expect(isValid).toBe(true);
    });
  });
});
