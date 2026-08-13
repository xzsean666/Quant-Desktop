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
