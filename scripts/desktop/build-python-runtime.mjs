import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// vn.py's Windows gateway wheels currently target CPython 3.10 and 3.13,
// so 3.10 is the stable embeddable version for the desktop runtime.
const pythonVersion = process.env.QUANT_PYTHON_VERSION || '3.10.11';
const outputDir = path.join(repoRoot, 'runtime/python/win-x64');
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quant-python-runtime-'));
const zipPath = path.join(tempDir, `python-${pythonVersion}-embed-amd64.zip`);
const getPipPath = path.join(tempDir, 'get-pip.py');
const pythonZipUrl = `https://www.python.org/ftp/python/${pythonVersion}/python-${pythonVersion}-embed-amd64.zip`;
const getPipUrl = 'https://bootstrap.pypa.io/get-pip.py';
const isWindows = process.platform === 'win32';
const wineCommand = process.env.WINE || 'wine';

function fail(message) {
  console.error(`Python runtime build failed: ${message}`);
  process.exit(1);
}

function commandExists(command) {
  const result = spawnSync('sh', ['-c', `command -v ${command}`], { stdio: 'ignore' });
  return !result.error && result.status === 0;
}

function run(command, args, options = {}) {
  console.log(`> ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    stdio: 'inherit',
    ...options,
  });
  if (result.error) fail(`${command}: ${result.error.message}`);
  if (result.status !== 0) fail(`${command} exited with code ${result.status}`);
}

function toWindowsPath(filePath) {
  if (isWindows) return filePath;
  const result = spawnSync('winepath', ['-w', filePath], { encoding: 'utf8' });
  if (!result.error && result.status === 0 && result.stdout.trim()) {
    return result.stdout.trim();
  }
  return `Z:${filePath.replaceAll('/', '\\')}`;
}

function runWindowsPython(pythonExe, args, options = {}) {
  const windowsArgs = isWindows
    ? args
    : args.map((arg) => typeof arg === 'string' && path.isAbsolute(arg) ? toWindowsPath(arg) : arg);
  if (isWindows) {
    run(pythonExe, windowsArgs, options);
  } else {
    run(wineCommand, [pythonExe, ...windowsArgs], {
      env: { ...process.env, WINEDEBUG: process.env.WINEDEBUG || '-all' },
      ...options,
    });
  }
}

if (isWindows) {
  run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'scripts/desktop/build-python-runtime.ps1']);
  process.exit(0);
}

if (!isWindows && !commandExists(wineCommand)) {
  fail(`Wine is not installed. Install it first, for example: sudo apt install wine64`);
}
if (!commandExists('curl')) fail('curl is required to download the official Python runtime and get-pip.py');
if (!commandExists('unzip')) fail('unzip is required to extract the official Python embeddable package');

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });

run('curl', ['-fL', '--retry', '3', '--retry-delay', '2', '-o', zipPath, pythonZipUrl]);
run('unzip', ['-q', '-o', zipPath, '-d', outputDir]);

const pthFile = fs.readdirSync(outputDir).find((name) => name.endsWith('._pth'));
if (!pthFile) fail(`Python embeddable ._pth file not found in ${outputDir}`);
const pthPath = path.join(outputDir, pthFile);
const pthLines = fs.readFileSync(pthPath, 'utf8').split(/\r?\n/).filter(Boolean);
const enabledLines = pthLines.map((line) => line.trim() === '#import site' ? 'import site' : line);
if (!enabledLines.includes('import site')) enabledLines.push('import site');
if (!enabledLines.includes('Lib/site-packages')) enabledLines.push('Lib/site-packages');
fs.writeFileSync(pthPath, `${enabledLines.join('\n')}\n`, 'utf8');

const pythonExe = path.join(outputDir, 'python.exe');
if (!fs.existsSync(pythonExe)) fail(`embedded Python executable not found: ${pythonExe}`);

run('curl', ['-fL', '--retry', '3', '--retry-delay', '2', '-o', getPipPath, getPipUrl]);
runWindowsPython(pythonExe, [getPipPath, '--no-warn-script-location', '--disable-pip-version-check']);

const requirementsPath = path.join(repoRoot, 'runtime/python/requirements.txt');
runWindowsPython(pythonExe, [
  '-m', 'pip', 'install',
  '--disable-pip-version-check',
  '--no-warn-script-location',
  '-r', requirementsPath,
]);

const engineSource = path.join(repoRoot, 'runtime/python/engine');
const engineDestination = path.join(outputDir, 'engine');
fs.cpSync(engineSource, engineDestination, { recursive: true, force: true });

run('pnpm', ['tsx', 'scripts/desktop/generate-manifest.ts', outputDir]);

const healthInput = JSON.stringify({
  request_id: 'runtime_build_health',
  command: 'health',
  timestamp: '2026-08-13T00:00:00.000Z',
  payload: {},
});
const engineScriptPath = path.join(outputDir, 'engine/engine.py');
const health = spawnSync(wineCommand, [pythonExe, toWindowsPath(engineScriptPath)], {
      input: `${healthInput}\n`,
      encoding: 'utf8',
      env: { ...process.env, WINEDEBUG: process.env.WINEDEBUG || '-all' },
    });
if (health.error || health.status !== 0 || !String(health.stdout).includes('"ok": true')) {
  console.error(health.stdout || '');
  console.error(health.stderr || '');
  fail('embedded Python engine health probe did not return ok=true');
}

console.log(`Embedded Windows Python runtime is ready at ${outputDir}`);
