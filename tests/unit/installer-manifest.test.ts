import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import * as fs from 'node:fs';
import { ManifestVerifier, RuntimeManifestSchema } from '@quant/desktop-runtime';

describe('Windows Runtime Manifest & Packaging Verification', () => {
  it('loads and validates the generated runtime manifest.json', () => {
    const manifestPath = path.resolve(__dirname, '../../runtime/python/manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);

    const raw = fs.readFileSync(manifestPath, 'utf8');
    const parsed = JSON.parse(raw);

    const manifest = RuntimeManifestSchema.parse(parsed);
    expect(manifest.runtime_id).toBe('python-vnpy-win-x64-3.9.2');
    expect(manifest.engine_protocol).toBe('1.0.0');
    expect(manifest.architecture).toBe('win-x64');
    expect(manifest.vc_runtime).toBe('vcredist_x64_2022');
    expect(manifest.gateway_packages.length).toBeGreaterThan(0);
    expect(manifest.strategy_apps).toContain('vnpy_ctastrategy');
    expect(manifest.backtest_apps).toContain('vnpy_ctabacktester');

    const verification = ManifestVerifier.verifyRuntimeDirectory(path.dirname(manifestPath), manifest);
    expect(verification.valid).toBe(true);
    expect(verification.missing_files.length).toBe(0);
    expect(verification.mismatched_files.length).toBe(0);
    expect(verification.checked_files_count).toBeGreaterThan(0);
  });
});
