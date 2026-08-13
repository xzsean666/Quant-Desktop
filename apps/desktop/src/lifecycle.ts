import { EventEmitter } from 'node:events';

export type AppLifecycleState = 'UNINITIALIZED' | 'STARTING' | 'READY' | 'CLOSING' | 'CLOSED' | 'FAILED';

export interface LifecycleDiagnostics {
  state: AppLifecycleState;
  startTime: string;
  readyTime?: string;
  closedTime?: string;
  error?: string;
  components: {
    electron: 'OK' | 'ERROR' | 'STOPPED';
    nextServer: 'STOPPED' | 'STARTING' | 'READY' | 'FAILED';
    pythonEngine: 'STOPPED' | 'STARTING' | 'READY' | 'FAILED';
  };
}

export class AppLifecycleManager extends EventEmitter {
  private state: AppLifecycleState = 'UNINITIALIZED';
  private startTime = new Date().toISOString();
  private readyTime?: string;
  private closedTime?: string;
  private lastError?: string;
  private teardownHooks: Array<() => Promise<void>> = [];

  private components = {
    electron: 'OK' as const,
    nextServer: 'STOPPED' as const,
    pythonEngine: 'STOPPED' as const,
  };

  public getState(): AppLifecycleState {
    return this.state;
  }

  public isReady(): boolean {
    return this.state === 'READY';
  }

  public setStarting(): void {
    if (this.state !== 'UNINITIALIZED' && this.state !== 'CLOSED') {
      throw new Error(`Cannot transition to STARTING from state: ${this.state}`);
    }
    this.state = 'STARTING';
    this.startTime = new Date().toISOString();
    this.emit('state_change', this.state);
  }

  public setReady(): void {
    if (this.state !== 'STARTING') {
      throw new Error(`Cannot transition to READY from state: ${this.state}`);
    }
    this.state = 'READY';
    this.readyTime = new Date().toISOString();
    this.emit('state_change', this.state);
  }

  public setComponentStatus(
    component: keyof LifecycleDiagnostics['components'],
    status: LifecycleDiagnostics['components'][keyof LifecycleDiagnostics['components']],
  ): void {
    (this.components as Record<string, string>)[component] = status;
    this.emit('component_status_change', { component, status });
  }

  public registerTeardownHook(hook: () => Promise<void>): void {
    this.teardownHooks.push(hook);
  }

  public async shutdown(error?: Error | string): Promise<void> {
    if (this.state === 'CLOSING' || this.state === 'CLOSED') {
      return;
    }

    if (error) {
      this.lastError = error instanceof Error ? error.message : String(error);
      this.state = 'FAILED';
    } else {
      this.state = 'CLOSING';
    }

    this.emit('state_change', this.state);

    // Execute teardown hooks in reverse order of registration (LIFO)
    const hooks = [...this.teardownHooks].reverse();
    for (const hook of hooks) {
      try {
        await Promise.race([
          hook(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Teardown hook timeout')), 5000)),
        ]);
      } catch (err) {
        console.error('Error executing teardown hook:', err);
      }
    }

    this.state = this.lastError ? 'FAILED' : 'CLOSED';
    this.closedTime = new Date().toISOString();
    this.components.nextServer = 'STOPPED';
    this.components.pythonEngine = 'STOPPED';
    this.emit('state_change', this.state);
  }

  public getDiagnostics(): LifecycleDiagnostics {
    return {
      state: this.state,
      startTime: this.startTime,
      readyTime: this.readyTime,
      closedTime: this.closedTime,
      error: this.lastError,
      components: { ...this.components },
    };
  }
}
