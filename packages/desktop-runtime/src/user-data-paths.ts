import * as os from 'node:os';
import * as path from 'node:path';
import * as fs from 'node:fs';

export interface UserDataLayout {
  rootDir: string;
  dataDir: string;
  secretsDir: string;
  logsDir: string;
  strategiesDir: string;
  updatesDir: string;
}

export class UserDataPaths {
  /**
   * Resolves the root user data directory for Quant Desktop.
   */
  public static getRootDir(customRoot?: string): string {
    if (customRoot) {
      return path.resolve(customRoot);
    }

    if (process.platform === 'win32') {
      const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
      return path.join(localAppData, 'QuantDesktop');
    }

    return path.join(os.homedir(), '.quant-desktop');
  }

  /**
   * Returns all standard subdirectories for Quant Desktop storage.
   */
  public static getLayout(customRoot?: string): UserDataLayout {
    const rootDir = UserDataPaths.getRootDir(customRoot);
    return {
      rootDir,
      dataDir: path.join(rootDir, 'data'),
      secretsDir: path.join(rootDir, 'secrets'),
      logsDir: path.join(rootDir, 'logs'),
      strategiesDir: path.join(rootDir, 'strategies'),
      updatesDir: path.join(rootDir, 'updates'),
    };
  }

  /**
   * Ensures all required user data directories exist on disk.
   */
  public static ensureDirectoriesExist(customRoot?: string): UserDataLayout {
    const layout = UserDataPaths.getLayout(customRoot);
    for (const dir of Object.values(layout)) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    return layout;
  }
}
