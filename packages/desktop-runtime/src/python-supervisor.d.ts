import { EventEmitter } from 'node:events';
import { EngineCommand, EngineMessage } from './ipc';
export interface PythonSupervisorOptions {
    pythonExecutable: string;
    engineScriptPath: string;
    cwd?: string;
    env?: Record<string, string>;
    commandTimeoutMs?: number;
    maxRestarts?: number;
}
export type SupervisorState = 'STOPPED' | 'STARTING' | 'READY' | 'STOPPING' | 'FAILED';
export declare class PythonSupervisor extends EventEmitter {
    private childProcess;
    private state;
    private pendingRequests;
    private restartCount;
    private readonly options;
    constructor(options: PythonSupervisorOptions);
    getState(): SupervisorState;
    isReady(): boolean;
    /**
     * Spawns the Python engine process and waits for the initial hello message.
     */
    start(): Promise<EngineMessage>;
    /**
     * Sends a structured command to the Python engine and awaits the matching response.
     */
    sendCommand(commandType: EngineCommand['command'], payload?: Record<string, unknown>, customTimeoutMs?: number): Promise<EngineMessage>;
    /**
     * Gracefully shuts down the engine or kills it immediately.
     */
    stop(forceKill?: boolean): Promise<void>;
    private handleStdoutLine;
    private handleProcessError;
    private handleProcessClose;
}
//# sourceMappingURL=python-supervisor.d.ts.map