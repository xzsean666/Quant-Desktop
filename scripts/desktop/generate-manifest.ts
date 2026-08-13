import * as fs from 'node:fs';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import { RuntimeManifest } from '../../packages/desktop-runtime/src/manifest';

function computeSha256(filePath: string): string {
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function scanDirRecursive(dir: string, baseDir: string, fileMap: Record<string, string>): void {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== '__pycache__' && entry.name !== '.git') {
        scanDirRecursive(fullPath, baseDir, fileMap);
      }
    } else if (entry.isFile()) {
      if (!entry.name.endsWith('.pyc') && entry.name !== 'manifest.json') {
        const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
        fileMap[relPath] = computeSha256(fullPath);
      }
    }
  }
}

export function generatePythonRuntimeManifest(runtimeDir: string, outputFile?: string): RuntimeManifest {
  const filesSha256: Record<string, string> = {};
  scanDirRecursive(runtimeDir, runtimeDir, filesSha256);

  const manifest: RuntimeManifest = {
    runtime_id: 'python-vnpy-win-x64-3.9.2',
    python_version: '3.12.3',
    vnpy_version: '3.9.2',
    gateway_packages: [
      { name: 'vnpy_ctp', version: '6.7.7.0', license: 'MIT' },
      { name: 'vnpy_tts', version: '6.7.2.0', license: 'MIT' },
      { name: 'vnpy_xtp', version: '2.2.33.2', license: 'LGPL' },
    ],
    strategy_apps: ['vnpy_ctastrategy'],
    backtest_apps: ['vnpy_ctabacktester'],
    architecture: 'win-x64',
    vc_runtime: 'vcredist_x64_2022',
    engine_protocol: '1.0.0',
    created_at: new Date().toISOString(),
    files_sha256: filesSha256,
  };

  const targetPath = outputFile || path.join(runtimeDir, 'manifest.json');
  fs.writeFileSync(targetPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Generated manifest at: ${targetPath} with ${Object.keys(filesSha256).length} files`);
  return manifest;
}

if (require.main === module || process.argv[1]?.endsWith('generate-manifest.ts')) {
  const targetDir = process.argv[2] || path.resolve(__dirname, '../../runtime/python');
  generatePythonRuntimeManifest(targetDir);
}
