"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.PythonSupervisor = void 0;
const node_child_process_1 = require("node:child_process");
const readline = __importStar(require("node:readline"));
const node_events_1 = require("node:events");
const ipc_1 = require("./ipc");
class PythonSupervisor extends node_events_1.EventEmitter {
    childProcess = null;
    state = 'STOPPED';
    pendingRequests = new Map();
    restartCount = 0;
    options;
    constructor(options) {
        super();
        this.options = {
            pythonExecutable: options.pythonExecutable,
            engineScriptPath: options.engineScriptPath,
            cwd: options.cwd || process.cwd(),
            env: options.env || {},
            commandTimeoutMs: options.commandTimeoutMs || 10000,
            maxRestarts: options.maxRestarts !== undefined ? options.maxRestarts : 3,
        };
    }
    getState() {
        return this.state;
    }
    isReady() {
        return this.state === 'READY' && this.childProcess !== null && !this.childProcess.killed;
    }
    /**
     * Spawns the Python engine process and waits for the initial hello message.
     */
    async start() {
        if (this.state === 'STARTING' || this.state === 'READY') {
            throw new Error(`Engine is already in ${this.state} state`);
        }
        this.state = 'STARTING';
        this.emit('state_change', this.state);
        return new Promise((resolve, reject) => {
            const startupTimeout = setTimeout(() => {
                this.stop(true);
                this.state = 'FAILED';
                this.emit('state_change', this.state);
                reject(new Error(`Python engine startup timed out after ${this.options.commandTimeoutMs}ms`));
            }, this.options.commandTimeoutMs);
            try {
                const env = {
                    ...process.env,
                    ...this.options.env,
                    PYTHONUNBUFFERED: '1',
                    PYTHONIOENCODING: 'utf-8',
                };
                const proc = (0, node_child_process_1.spawn)(this.options.pythonExecutable, [this.options.engineScriptPath], {
                    cwd: this.options.cwd,
                    env,
                    stdio: ['pipe', 'pipe', 'pipe'],
                });
                this.childProcess = proc;
                if (!proc.stdout || !proc.stdin || !proc.stderr) {
                    clearTimeout(startupTimeout);
                    this.state = 'FAILED';
                    throw new Error('Failed to attach stdio pipes to Python process');
                }
                const rl = readline.createInterface({
                    input: proc.stdout,
                    crlfDelay: Infinity,
                });
                let firstHelloHandled = false;
                rl.on('line', (line) => {
                    this.handleStdoutLine(line, (helloMsg) => {
                        if (!firstHelloHandled) {
                            firstHelloHandled = true;
                            clearTimeout(startupTimeout);
                            this.state = 'READY';
                            this.emit('state_change', this.state);
                            resolve(helloMsg);
                        }
                    });
                });
                proc.stderr.on('data', (data) => {
                    const stderrText = data.toString('utf8').trim();
                    if (stderrText) {
                        this.emit('stderr', stderrText);
                    }
                });
                proc.on('error', (err) => {
                    clearTimeout(startupTimeout);
                    this.handleProcessError(err);
                    if (this.state === 'STARTING') {
                        reject(err);
                    }
                });
                proc.on('close', (code, signal) => {
                    clearTimeout(startupTimeout);
                    this.handleProcessClose(code, signal);
                    if (this.state === 'STARTING') {
                        reject(new Error(`Python engine exited prematurely with code ${code}, signal ${signal}`));
                    }
                });
            }
            catch (err) {
                clearTimeout(startupTimeout);
                this.state = 'FAILED';
                this.emit('state_change', this.state);
                reject(err);
            }
        });
    }
    /**
     * Sends a structured command to the Python engine and awaits the matching response.
     */
    async sendCommand(commandType, payload = {}, customTimeoutMs) {
        if (!this.childProcess || !this.childProcess.stdin || this.state !== 'READY') {
            throw new Error(`Engine is not ready (current state: ${this.state})`);
        }
        const requestId = `cmd_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        const command = {
            request_id: requestId,
            command: commandType,
            timestamp: new Date().toISOString(),
            payload,
        };
        const timeoutMs = customTimeoutMs || this.options.commandTimeoutMs;
        return new Promise((resolve, reject) => {
            const timeoutTimer = setTimeout(() => {
                this.pendingRequests.delete(requestId);
                reject(new Error(`Command '${commandType}' (request_id: ${requestId}) timed out after ${timeoutMs}ms`));
            }, timeoutMs);
            this.pendingRequests.set(requestId, {
                resolve,
                reject,
                timeoutTimer,
            });
            const jsonLine = (0, ipc_1.formatCommand)(command);
            this.childProcess?.stdin?.write(jsonLine, 'utf8', (err) => {
                if (err) {
                    clearTimeout(timeoutTimer);
                    this.pendingRequests.delete(requestId);
                    reject(err);
                }
            });
        });
    }
    /**
     * Gracefully shuts down the engine or kills it immediately.
     */
    async stop(forceKill = false) {
        if (this.state === 'STOPPED' || !this.childProcess) {
            return;
        }
        this.state = 'STOPPING';
        this.emit('state_change', this.state);
        // Reject all pending requests
        for (const [reqId, req] of this.pendingRequests.entries()) {
            clearTimeout(req.timeoutTimer);
            req.reject(new Error('Engine is shutting down'));
        }
        this.pendingRequests.clear();
        if (!forceKill && this.childProcess.stdin) {
            try {
                await this.sendCommand('shutdown', { timeout_ms: 2000 }, 3000);
            }
            catch {
                // Fallback to SIGTERM/SIGKILL if shutdown command fails
            }
        }
        if (this.childProcess && !this.childProcess.killed) {
            try {
                this.childProcess.kill('SIGTERM');
            }
            catch {
                this.childProcess.kill('SIGKILL');
            }
        }
        this.childProcess = null;
        this.state = 'STOPPED';
        this.emit('state_change', this.state);
    }
    handleStdoutLine(line, onFirstHello) {
        try {
            const message = (0, ipc_1.parseEngineMessage)(line);
            this.emit('message', message);
            this.emit(message.type, message);
            // Handle first hello handshake
            if (message.type === 'hello' && onFirstHello) {
                onFirstHello(message);
                return;
            }
            // Check if this message resolves any pending request
            if (message.request_id && this.pendingRequests.has(message.request_id)) {
                const pending = this.pendingRequests.get(message.request_id);
                clearTimeout(pending.timeoutTimer);
                this.pendingRequests.delete(message.request_id);
                pending.resolve(message);
            }
        }
        catch (err) {
            this.emit('protocol_error', { line, error: err instanceof Error ? err.message : String(err) });
        }
    }
    handleProcessError(err) {
        this.emit('error', err);
    }
    handleProcessClose(code, signal) {
        const wasRunning = this.state === 'READY' || this.state === 'STARTING';
        this.childProcess = null;
        if (this.state !== 'STOPPING') {
            this.state = 'FAILED';
            this.emit('state_change', this.state);
            this.emit('crash', { code, signal, restartCount: this.restartCount });
            // Check if we should attempt auto-recovery
            if (wasRunning && this.restartCount < this.options.maxRestarts) {
                this.restartCount++;
                setTimeout(() => {
                    this.start().catch((err) => {
                        this.emit('restart_failed', err);
                    });
                }, 1000 * Math.pow(2, this.restartCount - 1));
            }
        }
        else {
            this.state = 'STOPPED';
            this.emit('state_change', this.state);
        }
    }
}
exports.PythonSupervisor = PythonSupervisor;
