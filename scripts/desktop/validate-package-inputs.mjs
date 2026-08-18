import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const requiredFiles = [
  ['desktop host', 'apps/desktop/dist/main.js'],
  ['packaged Next standalone server', 'apps/web/.next/standalone-packaged/apps/web/server.js'],
  ['packaged Next static assets', 'apps/web/.next/standalone-packaged/apps/web/.next/static'],
  ['embedded Python executable', 'runtime/python/win-x64/python.exe'],
  ['Python engine entrypoint', 'runtime/python/win-x64/engine/engine.py'],
  ['runtime manifest', 'runtime/python/win-x64/manifest.json'],
  ['vn.py package', 'runtime/python/win-x64/Lib/site-packages/vnpy'],
  ['vn.py paper account package', 'runtime/python/win-x64/Lib/site-packages/vnpy_paperaccount'],
  ['vn.py strategy package', 'runtime/python/win-x64/Lib/site-packages/vnpy_ctastrategy'],
  ['vn.py backtesting package', 'runtime/python/win-x64/Lib/site-packages/vnpy_ctabacktester'],
];

const missing = requiredFiles.filter(([, relativePath]) => {
  return !fs.existsSync(path.join(repoRoot, relativePath));
});

if (missing.length > 0) {
  console.error('Windows package inputs are incomplete. Run the full Windows build first:');
  console.error('  pwsh scripts/desktop/build-windows.ps1');
  for (const [label, relativePath] of missing) {
    console.error(`  missing ${label}: ${relativePath}`);
  }
  process.exit(1);
}

function directorySize(directory) {
  let total = 0;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      total += directorySize(entryPath);
    } else if (entry.isFile()) {
      total += fs.statSync(entryPath).size;
    }
  }
  return total;
}

const runtimeDirectory = path.join(repoRoot, 'runtime/python/win-x64');
const runtimeBytes = directorySize(runtimeDirectory);
if (runtimeBytes === 0) {
  console.error(`Embedded Python runtime is empty: ${runtimeDirectory}`);
  process.exit(1);
}

console.log(`Packaging complete runtime: ${(runtimeBytes / 1024 / 1024).toFixed(1)} MiB`);
console.log('Required Web, Electron, Python engine, and manifest inputs are present.');
