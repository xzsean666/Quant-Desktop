import { spawn, ChildProcess } from 'node:child_process';
import * as http from 'node:http';
import * as net from 'node:net';
import * as path from 'node:path';
import { EventEmitter } from 'node:events';

export interface NextServerOptions {
  isDev: boolean;
  appDir: string;
  standaloneScriptPath?: string;
  preferredPort?: number;
  healthTimeoutMs?: number;
}

export class NextServerLauncher extends EventEmitter {
  private childProcess: ChildProcess | null = null;
  private port: number = 0;
  private url: string = '';
  private running: boolean = false;
  private readonly options: NextServerOptions;

  constructor(options: NextServerOptions) {
    super();
    this.options = {
      healthTimeoutMs: 15000,
      ...options,
    };
    this.port = options.preferredPort || 0;
  }

  public getPort(): number {
    return this.port;
  }

  public getUrl(): string {
    return this.url;
  }

  public getIsRunning(): boolean {
    return this.running;
  }

  public isRunning(): boolean {
    return this.running;
  }

  /**
   * Finds an available loopback port.
   */
  public static async findAvailablePort(startPort = 3000): Promise<number> {
    return new Promise((resolve, reject) => {
      const server = net.createServer();
      server.unref();
      server.on('error', (err: any) => {
        if (err.code === 'EADDRINUSE') {
          resolve(NextServerLauncher.findAvailablePort(startPort + 1));
        } else {
          reject(err);
        }
      });

      server.listen({ host: '127.0.0.1', port: startPort }, () => {
        const addr = server.address() as net.AddressInfo;
        const assignedPort = addr.port;
        server.close(() => {
          resolve(assignedPort);
        });
      });
    });
  }

  /**
   * Starts Next.js standalone server and waits for health endpoint.
   */
  public async start(): Promise<string> {
    if (this.running) {
      return this.url;
    }

    this.port = this.options.preferredPort || (await NextServerLauncher.findAvailablePort(3000));
    this.url = `http://127.0.0.1:${this.port}`;

    return new Promise(async (resolve, reject) => {
      let started = false;
      const timeoutTimer = setTimeout(() => {
        if (!started) {
          this.stop();
          reject(new Error(`Next.js server failed to become healthy within ${this.options.healthTimeoutMs}ms`));
        }
      }, this.options.healthTimeoutMs);

      try {
        const env: NodeJS.ProcessEnv = {
          ...process.env,
          NODE_ENV: this.options.isDev ? 'development' : 'production',
          PORT: String(this.port),
          HOSTNAME: '127.0.0.1',
        };

        if (!this.options.isDev) {
          env.NODE_PATH = [
            path.join(this.options.appDir, 'node_modules'),
            env.NODE_PATH,
          ].filter(Boolean).join(path.delimiter);
        }

        if (this.options.isDev) {
          // Dev mode: spawn `pnpm next dev`
          this.childProcess = spawn(
            'pnpm',
            ['--filter', '@quant/web', 'dev', '--port', String(this.port), '--hostname', '127.0.0.1'],
            {
              cwd: this.options.appDir,
              env,
              stdio: 'pipe',
            },
          );
        } else {
          // Standalone production mode: node server.js
          const serverScript =
            this.options.standaloneScriptPath ||
            path.join(this.options.appDir, 'apps/web/server.js');

          // Electron's executable needs this flag when reused as the Node.js
          // runtime for the standalone Next.js server on packaged Windows.
          this.childProcess = spawn(process.execPath, [serverScript], {
            cwd: path.dirname(serverScript),
            env: { ...env, ELECTRON_RUN_AS_NODE: '1' },
            stdio: 'pipe',
          });
        }

        this.childProcess.on('error', (err) => {
          if (!started) {
            clearTimeout(timeoutTimer);
            reject(err);
          }
          this.emit('error', err);
        });

        this.childProcess.on('exit', (code, signal) => {
          this.running = false;
          this.emit('exit', { code, signal });
        });

        // Poll health endpoint
        const pollInterval = setInterval(async () => {
          const isHealthy = await this.checkHealth();
          if (isHealthy && !started) {
            started = true;
            this.running = true;
            clearInterval(pollInterval);
            clearTimeout(timeoutTimer);
            this.emit('ready', this.url);
            resolve(this.url);
          }
        }, 500);

      } catch (err) {
        clearTimeout(timeoutTimer);
        reject(err);
      }
    });
  }

  /**
   * Healthcheck request to loopback server.
   */
  public async checkHealth(): Promise<boolean> {
    return new Promise((resolve) => {
      const req = http.get(
        {
          host: '127.0.0.1',
          port: this.port,
          path: '/api/health',
          timeout: 2000,
        },
        (res) => {
          resolve(res.statusCode === 200 || res.statusCode === 404); // 404 is also up if api/health not mounted
        },
      );

      req.on('error', () => {
        resolve(false);
      });

      req.on('timeout', () => {
        req.destroy();
        resolve(false);
      });
    });
  }

  /**
   * Stops Next server process.
   */
  public async stop(): Promise<void> {
    if (!this.childProcess) {
      this.running = false;
      return;
    }

    return new Promise((resolve) => {
      const proc = this.childProcess;
      this.childProcess = null;
      this.running = false;

      if (!proc || proc.killed) {
        resolve();
        return;
      }

      proc.kill('SIGTERM');
      const forceKillTimer = setTimeout(() => {
        try {
          proc.kill('SIGKILL');
        } catch {}
        resolve();
      }, 3000);

      proc.once('exit', () => {
        clearTimeout(forceKillTimer);
        resolve();
      });
    });
  }
}
