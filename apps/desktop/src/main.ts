import { app, BrowserWindow, ipcMain, shell, IpcMainInvokeEvent, Event as ElectronEvent } from 'electron';
import * as path from 'node:path';
import * as os from 'node:os';
import * as fs from 'node:fs';
import {
  PythonSupervisor,
  DesktopSecretVault,
  UserDataPaths,
  ENGINE_PROTOCOL_VERSION,
  EngineCommand,
} from '@quant/desktop-runtime';
import { AppLifecycleManager } from './lifecycle';
import { NextServerLauncher } from './next-server';

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

let mainWindow: BrowserWindow | null = null;
let supervisor: PythonSupervisor | null = null;
let nextLauncher: NextServerLauncher | null = null;
const lifecycle = new AppLifecycleManager();

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function getAppPaths() {
  return UserDataPaths.ensureDirectoriesExist();
}

function resolvePythonPaths() {
  if (isDev) {
    const engineScript = path.resolve(__dirname, '../../../runtime/python/engine/engine.py');
    return {
      pythonExecutable: process.platform === 'win32' ? 'python' : 'python3',
      engineScriptPath: engineScript,
    };
  } else {
    // Production packaged layout
    const resourcesDir = (process as any).resourcesPath || process.cwd();
    const pythonExe =
      process.platform === 'win32'
        ? path.join(resourcesDir, 'runtime/python/python.exe')
        : path.join(resourcesDir, 'runtime/python/bin/python3');
    const engineScript = path.join(resourcesDir, 'runtime/python/engine/engine.py');
    return {
      pythonExecutable: pythonExe,
      engineScriptPath: engineScript,
    };
  }
}

let splashWindow: BrowserWindow | null = null;

function createSplashScreen(): BrowserWindow {
  const splash = new BrowserWindow({
    width: 460,
    height: 280,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  const splashHtml = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", sans-serif; }
      body {
        width: 100vw; height: 100vh;
        display: flex; align-items: center; justify-content: center;
        background: transparent; -webkit-app-region: drag; user-select: none;
      }
      .card {
        width: 440px; height: 260px;
        background: linear-gradient(145deg, #0b111e, #070a12);
        border: 1px solid rgba(56, 189, 248, 0.25);
        border-radius: 16px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8), 0 0 30px rgba(14, 165, 233, 0.15);
        padding: 28px 24px;
        display: flex; flex-direction: column; justify-content: space-between;
      }
      .header { display: flex; align-items: center; gap: 14px; }
      .logo {
        width: 42px; height: 42px; border-radius: 10px;
        background: linear-gradient(135deg, #0ea5e9, #6366f1);
        display: flex; align-items: center; justify-content: center;
        color: white; font-weight: 800; font-size: 20px;
        box-shadow: 0 4px 14px rgba(14, 165, 233, 0.4);
      }
      .title-group h1 { font-size: 17px; font-weight: 700; color: #f8fafc; letter-spacing: 0.5px; }
      .title-group p { font-size: 12px; color: #94a3b8; margin-top: 2px; }
      .status-box {
        background: rgba(15, 23, 42, 0.6);
        border: 1px solid rgba(51, 65, 85, 0.4);
        border-radius: 10px;
        padding: 12px 14px;
      }
      .status-text { font-size: 12px; color: #38bdf8; font-weight: 500; margin-bottom: 8px; display: flex; justify-content: space-between; }
      .progress-bar {
        width: 100%; height: 4px; background: #1e293b; border-radius: 2px; overflow: hidden; position: relative;
      }
      .progress-fill {
        height: 100%; background: linear-gradient(90deg, #0ea5e9, #38bdf8, #818cf8);
        width: 100%; border-radius: 2px;
        animation: progress-slide 1.8s infinite ease-in-out;
      }
      @keyframes progress-slide {
        0% { transform: translateX(-100%); }
        50% { transform: translateX(0%); }
        100% { transform: translateX(100%); }
      }
      .footer {
        display: flex; justify-content: space-between; font-size: 11px; color: #64748b;
      }
      .pill {
        background: rgba(16, 185, 129, 0.12); color: #34d399; padding: 2px 8px; border-radius: 6px; font-weight: 600; font-size: 10px; border: 1px solid rgba(16, 185, 129, 0.25);
      }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="header">
        <div class="logo">Q</div>
        <div class="title-group">
          <h1>Quant Desktop</h1>
          <p>Windows 专业量化交易终端 · v1.0.0</p>
        </div>
      </div>
      <div class="status-box">
        <div class="status-text">
          <span>正在启动 Python 3.12 交易引擎...</span>
          <span class="pill">DEMO / VNPY READY</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill"></div>
        </div>
      </div>
      <div class="footer">
        <span>© 2026 Quant Services · 离线仿真与实盘准入门禁</span>
        <span>x64 Native</span>
      </div>
    </div>
  </body>
  </html>
  `;

  splash.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(splashHtml)}`);
  splash.show();
  return splash;
}

async function createMainWindow(serverUrl: string) {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#090d16',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
      splashWindow = null;
    }
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(serverUrl);
}

function registerIpcHandlers(secretStorage: DesktopSecretVault) {
  ipcMain.handle('quant-desktop:get-app-info', () => {
    return {
      version: app.getVersion(),
      platform: process.platform,
      arch: process.arch,
      protocolVersion: ENGINE_PROTOCOL_VERSION,
      mode: isDev ? 'DEVELOPMENT' : 'PRODUCTION',
    };
  });

  ipcMain.handle('quant-desktop:get-runtime-health', async () => {
    if (!supervisor || !supervisor.isReady()) {
      return { ok: false, message: 'Python engine is not ready' };
    }
    return supervisor.sendCommand('health');
  });

  ipcMain.handle('quant-desktop:get-diagnostics', () => {
    return lifecycle.getDiagnostics();
  });

  ipcMain.handle('quant-desktop:select-mode', async (_event: IpcMainInvokeEvent, _mode: string) => {
    if (!supervisor || !supervisor.isReady()) {
      throw new Error('Python engine is not running');
    }
    return true;
  });

  ipcMain.handle(
    'quant-desktop:send-engine-command',
    async (_event: IpcMainInvokeEvent, { command, payload }: { command: EngineCommand['command']; payload?: Record<string, unknown> }) => {
      if (!supervisor || !supervisor.isReady()) {
        throw new Error('Python engine is not ready');
      }
      return supervisor.sendCommand(command, payload || {});
    },
  );

  ipcMain.handle('quant-desktop:get-secret-metadata', () => {
    return secretStorage.listMetadata();
  });

  ipcMain.handle(
    'quant-desktop:save-gateway-secret',
    (_event: IpcMainInvokeEvent, { gatewayId, accountAlias, key, value }: { gatewayId: string; accountAlias: string; key: string; value: string }) => {
      const secretRef = `sec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const meta = secretStorage.storeSecret(secretRef, gatewayId, accountAlias, { [key]: value });
      return meta.secret_ref;
    },
  );

  ipcMain.handle('quant-desktop:delete-gateway-secret', (_event: IpcMainInvokeEvent, secretRef: string) => {
    return secretStorage.deleteSecret(secretRef);
  });

  ipcMain.handle('quant-desktop:open-external-url', async (_event: IpcMainInvokeEvent, url: string) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      await shell.openExternal(url);
    }
  });
}

async function bootstrap() {
  lifecycle.setStarting();

  if (!isDev) {
    splashWindow = createSplashScreen();
  }

  const userPaths = getAppPaths();
  const secretStorage = new DesktopSecretVault(userPaths.secretsDir);

  registerIpcHandlers(secretStorage);

  // Initialize Next.js Launcher
  const appWebDir = isDev
    ? path.resolve(__dirname, '../../web')
    : path.join((process as any).resourcesPath || process.cwd(), 'web');

  nextLauncher = new NextServerLauncher({
    isDev,
    appDir: appWebDir,
    standaloneScriptPath: isDev
      ? undefined
      : path.join(appWebDir, 'apps/web/server.js'),
  });

  lifecycle.registerTeardownHook(async () => {
    if (nextLauncher) {
      await nextLauncher.stop();
    }
  });

  // Initialize Python Supervisor
  const pyPaths = resolvePythonPaths();
  supervisor = new PythonSupervisor({
    pythonExecutable: pyPaths.pythonExecutable,
    engineScriptPath: pyPaths.engineScriptPath,
    cwd: path.dirname(pyPaths.engineScriptPath),
    commandTimeoutMs: 15000,
  });

  supervisor.on('message', (msg: any) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('quant-desktop:engine-event', msg);
    }
  });

  lifecycle.registerTeardownHook(async () => {
    if (supervisor) {
      await supervisor.stop();
    }
  });

  try {
    // 1. Start Python engine sidecar
    lifecycle.setComponentStatus('pythonEngine', 'STARTING');
    await supervisor.start();
    lifecycle.setComponentStatus('pythonEngine', 'READY');

    // 2. Start Next server
    lifecycle.setComponentStatus('nextServer', 'STARTING');
    const serverUrl = isDev ? 'http://127.0.0.1:3000' : await nextLauncher.start();
    lifecycle.setComponentStatus('nextServer', 'READY');

    // 3. Create Desktop Window
    await createMainWindow(serverUrl);

    lifecycle.setReady();
  } catch (err) {
    console.error('Bootstrap failed:', err);
    await lifecycle.shutdown(err as Error);
    app.quit();
  }
}

app.whenReady().then(bootstrap);

app.on('window-all-closed', async () => {
  if (process.platform !== 'darwin') {
    await lifecycle.shutdown();
    app.quit();
  }
});

app.on('before-quit', async (event: ElectronEvent) => {
  if (lifecycle.getState() !== 'CLOSED') {
    event.preventDefault();
    await lifecycle.shutdown();
    app.exit(0);
  }
});
