import { spawnSync } from 'node:child_process';
import process from 'node:process';

function run(command, args) {
  console.log(`> ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.error) {
    console.error(`${command}: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('node', ['scripts/desktop/bump-desktop-version.mjs']);

if (process.platform === 'win32') {
  run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'scripts/desktop/build-windows.ps1']);
} else {
  run('pnpm', ['--filter', '@quant/shared', 'build']);
  run('pnpm', ['--filter', '@quant/desktop-runtime', 'build']);
  run('pnpm', ['--filter', '@quant/trading', 'build']);
  run('pnpm', ['--filter', '@quant/web', 'build']);
  run('node', ['scripts/desktop/prepare-web-runtime.mjs']);
  run('pnpm', ['--filter', '@quant/desktop', 'build']);
  run('node', ['scripts/desktop/build-python-runtime.mjs']);
  run('node', ['scripts/desktop/validate-package-inputs.mjs']);
  run('pnpm', [
    '--filter', '@quant/desktop', 'exec', 'electron-builder',
    '--win', 'nsis', '--x64',
    '--config.win.signAndEditExecutable=false',
  ]);
}
