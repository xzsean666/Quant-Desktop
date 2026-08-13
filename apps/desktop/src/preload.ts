import { contextBridge, ipcRenderer } from 'electron';

export interface AppInfo {
  version: string;
  platform: string;
  arch: string;
  protocolVersion: string;
  mode: string;
}

export interface ElectronDesktopAPI {
  getAppInfo: () => Promise<AppInfo>;
  getRuntimeHealth: () => Promise<any>;
  getDiagnostics: () => Promise<any>;
  selectMode: (mode: 'DEMO_VNPY' | 'BACKTEST_VNPY' | 'LIVE_VNPY') => Promise<boolean>;
  sendEngineCommand: (command: string, payload?: Record<string, unknown>) => Promise<any>;
  onEngineMessage: (callback: (message: any) => void) => () => void;
  getSecretMetadata: () => Promise<any[]>;
  saveGatewaySecret: (gatewayId: string, accountAlias: string, key: string, value: string) => Promise<string>;
  deleteGatewaySecret: (secretRef: string) => Promise<boolean>;
  openExternalUrl: (url: string) => Promise<void>;
}

const desktopAPI: ElectronDesktopAPI = {
  getAppInfo: async () => {
    return ipcRenderer.invoke('quant-desktop:get-app-info');
  },
  getRuntimeHealth: async () => {
    return ipcRenderer.invoke('quant-desktop:get-runtime-health');
  },
  getDiagnostics: async () => {
    return ipcRenderer.invoke('quant-desktop:get-diagnostics');
  },
  selectMode: async (mode) => {
    return ipcRenderer.invoke('quant-desktop:select-mode', mode);
  },
  sendEngineCommand: async (command, payload = {}) => {
    return ipcRenderer.invoke('quant-desktop:send-engine-command', { command, payload });
  },
  onEngineMessage: (callback) => {
    const handler = (_event: Electron.IpcRendererEvent, data: any) => {
      callback(data);
    };
    ipcRenderer.on('quant-desktop:engine-event', handler);
    return () => {
      ipcRenderer.removeListener('quant-desktop:engine-event', handler);
    };
  },
  getSecretMetadata: async () => {
    return ipcRenderer.invoke('quant-desktop:get-secret-metadata');
  },
  saveGatewaySecret: async (gatewayId, accountAlias, key, value) => {
    return ipcRenderer.invoke('quant-desktop:save-gateway-secret', {
      gatewayId,
      accountAlias,
      key,
      value,
    });
  },
  deleteGatewaySecret: async (secretRef) => {
    return ipcRenderer.invoke('quant-desktop:delete-gateway-secret', secretRef);
  },
  openExternalUrl: async (url) => {
    return ipcRenderer.invoke('quant-desktop:open-external-url', url);
  },
};

contextBridge.exposeInMainWorld('quantDesktop', desktopAPI);
contextBridge.exposeInMainWorld('electronAPI', desktopAPI);
