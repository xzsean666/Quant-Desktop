"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BacktestResultPayloadSchema = exports.ProbeResultPayloadSchema = exports.HealthResponsePayloadSchema = exports.HelloPayloadSchema = exports.EngineMessageSchema = exports.EngineMessageTypeSchema = exports.ShutdownPayloadSchema = exports.SubscribePayloadSchema = exports.RunBacktestPayloadSchema = exports.StopStrategyPayloadSchema = exports.StartStrategyPayloadSchema = exports.DisconnectCommandPayloadSchema = exports.ConnectCommandPayloadSchema = exports.ProbeGatewayPayloadSchema = exports.HealthCommandPayloadSchema = exports.EngineCommandSchema = exports.EngineCommandTypeSchema = exports.ENGINE_PROTOCOL_VERSION = void 0;
exports.formatCommand = formatCommand;
exports.parseEngineMessage = parseEngineMessage;
const zod_1 = require("zod");
const shared_1 = require("@quant/shared");
const manifest_1 = require("./manifest");
exports.ENGINE_PROTOCOL_VERSION = '1.0.0';
// Command Types
exports.EngineCommandTypeSchema = zod_1.z.enum([
    'hello',
    'health',
    'probe_gateway',
    'connect',
    'disconnect',
    'start_strategy',
    'stop_strategy',
    'run_backtest',
    'subscribe',
    'shutdown',
]);
// Generic Command Envelope
exports.EngineCommandSchema = zod_1.z.object({
    request_id: zod_1.z.string().min(1),
    command: exports.EngineCommandTypeSchema,
    timestamp: shared_1.ISODateStringSchema,
    payload: zod_1.z.record(zod_1.z.unknown()).default({}),
}).strict();
// Specific Command Payloads
exports.HealthCommandPayloadSchema = zod_1.z.object({}).strict();
exports.ProbeGatewayPayloadSchema = zod_1.z.object({
    gateway_id: zod_1.z.string().min(1),
    environment: zod_1.z.enum(['DEMO', 'LIVE', 'TEST']),
    endpoint_name: zod_1.z.string().optional(),
    fields: zod_1.z.record(zod_1.z.unknown()),
}).strict();
exports.ConnectCommandPayloadSchema = zod_1.z.object({
    profile: manifest_1.EngineProfileSchema,
    config: manifest_1.VnpyGatewayConfigSchema,
    resolved_secrets: zod_1.z.record(zod_1.z.string()).optional(),
}).strict();
exports.DisconnectCommandPayloadSchema = zod_1.z.object({
    gateway_id: zod_1.z.string().min(1),
    config_id: zod_1.z.string().optional(),
}).strict();
exports.StartStrategyPayloadSchema = zod_1.z.object({
    strategy_id: zod_1.z.string().min(1),
    run_id: zod_1.z.string().min(1),
    class_name: zod_1.z.string().min(1),
    script_content: zod_1.z.string().min(1),
    parameters: zod_1.z.record(zod_1.z.union([zod_1.z.string(), zod_1.z.number(), zod_1.z.boolean()])),
    gateway_config_id: zod_1.z.string().optional(),
    mode: zod_1.z.enum(['DEMO', 'DRY_RUN', 'LIVE']),
}).strict();
exports.StopStrategyPayloadSchema = zod_1.z.object({
    strategy_id: zod_1.z.string().min(1),
    run_id: zod_1.z.string().min(1),
}).strict();
exports.RunBacktestPayloadSchema = zod_1.z.object({
    strategy_id: zod_1.z.string().min(1),
    class_name: zod_1.z.string().min(1),
    script_content: zod_1.z.string().min(1),
    parameters: zod_1.z.record(zod_1.z.union([zod_1.z.string(), zod_1.z.number(), zod_1.z.boolean()])),
    symbol: zod_1.z.string().min(1),
    exchange: zod_1.z.string().min(1),
    start_date: zod_1.z.string().min(1),
    end_date: zod_1.z.string().min(1),
    interval: zod_1.z.string().default('1m'),
    rate: zod_1.z.number().nonnegative().default(0.0001),
    slippage: zod_1.z.number().nonnegative().default(0),
    size: zod_1.z.number().positive().default(1),
    capital: zod_1.z.number().positive().default(1000000),
    dataset_id: zod_1.z.string().optional(),
}).strict();
exports.SubscribePayloadSchema = zod_1.z.object({
    symbol: zod_1.z.string().min(1),
    exchange: zod_1.z.string().min(1),
    gateway_id: zod_1.z.string().optional(),
}).strict();
exports.ShutdownPayloadSchema = zod_1.z.object({
    timeout_ms: zod_1.z.number().int().positive().default(5000),
    reason: zod_1.z.string().optional(),
}).strict();
// Event / Response Message Types
exports.EngineMessageTypeSchema = zod_1.z.enum([
    'hello',
    'health_response',
    'probe_result',
    'connect_response',
    'disconnect_response',
    'start_strategy_response',
    'stop_strategy_response',
    'run_backtest_response',
    'tick',
    'bar',
    'order',
    'trade',
    'position',
    'account',
    'log',
    'error',
]);
exports.EngineMessageSchema = zod_1.z.object({
    type: exports.EngineMessageTypeSchema,
    protocol_version: zod_1.z.string().default(exports.ENGINE_PROTOCOL_VERSION),
    occurred_at: zod_1.z.string(),
    request_id: zod_1.z.string().nullable().optional(),
    event_id: zod_1.z.string().nullable().optional(),
    mode: zod_1.z.enum(['DEMO', 'DRY_RUN', 'LIVE', 'NONE']).default('NONE'),
    payload: zod_1.z.record(zod_1.z.unknown()),
}).strict();
// Specific Response / Event Payloads
exports.HelloPayloadSchema = zod_1.z.object({
    protocol_version: zod_1.z.string(),
    runtime_id: zod_1.z.string(),
    python_version: zod_1.z.string(),
    vnpy_version: zod_1.z.string(),
    gateway_ids: zod_1.z.array(zod_1.z.string()),
    strategy_apps: zod_1.z.array(zod_1.z.string()),
    backtest_apps: zod_1.z.array(zod_1.z.string()),
    capabilities: zod_1.z.record(zod_1.z.boolean()),
}).strict();
exports.HealthResponsePayloadSchema = zod_1.z.object({
    ok: zod_1.z.boolean(),
    runtime_id: zod_1.z.string(),
    python_version: zod_1.z.string(),
    vnpy_version: zod_1.z.string(),
    gateways: zod_1.z.array(manifest_1.VnpyGatewayManifestSchema),
    paper_account_ready: zod_1.z.boolean(),
    backtester_ready: zod_1.z.boolean(),
    errors: zod_1.z.array(zod_1.z.string()).optional(),
}).strict();
exports.ProbeResultPayloadSchema = zod_1.z.object({
    gateway_id: zod_1.z.string(),
    ok: zod_1.z.boolean(),
    overall_status: zod_1.z.enum(['CONNECTED', 'DEGRADED', 'FAILED']),
    channels: zod_1.z.object({
        transport: zod_1.z.object({ state: zod_1.z.string(), latency_ms: zod_1.z.number() }),
        market_data: zod_1.z.object({ state: zod_1.z.string(), latency_ms: zod_1.z.number() }),
        trading: zod_1.z.object({ state: zod_1.z.string(), latency_ms: zod_1.z.number() }),
        account: zod_1.z.object({ state: zod_1.z.string(), latency_ms: zod_1.z.number() }),
    }),
    latency_ms: zod_1.z.number(),
    redacted_account_id: zod_1.z.string().optional(),
    diagnostics: zod_1.z.array(zod_1.z.object({
        level: zod_1.z.enum(['INFO', 'WARN', 'ERROR']),
        message: zod_1.z.string(),
        timestamp: shared_1.ISODateStringSchema,
    })).optional(),
}).strict();
exports.BacktestResultPayloadSchema = zod_1.z.object({
    strategy_id: zod_1.z.string(),
    total_trades: zod_1.z.number(),
    winning_trades: zod_1.z.number(),
    losing_trades: zod_1.z.number(),
    win_rate: zod_1.z.number(),
    total_return: zod_1.z.number(),
    annual_return: zod_1.z.number(),
    sharpe_ratio: zod_1.z.number(),
    max_drawdown: zod_1.z.number(),
    total_commission: zod_1.z.number(),
    capital: zod_1.z.number(),
    end_balance: zod_1.z.number(),
    pnl_series: zod_1.z.array(zod_1.z.object({
        date: zod_1.z.string(),
        balance: zod_1.z.number(),
        drawdown: zod_1.z.number(),
    })),
    trades: zod_1.z.array(zod_1.z.object({
        trade_id: zod_1.z.string(),
        symbol: zod_1.z.string(),
        direction: zod_1.z.string(),
        offset: zod_1.z.string(),
        price: zod_1.z.number(),
        volume: zod_1.z.number(),
        time: zod_1.z.string(),
        pnl: zod_1.z.number().optional(),
    })),
}).strict();
/**
 * Format an engine command to a newline-terminated JSONL string.
 */
function formatCommand(command) {
    return JSON.stringify(command) + '\n';
}
/**
 * Parse an incoming JSONL line from engine stdout.
 */
function parseEngineMessage(line) {
    const trimmed = line.trim();
    if (!trimmed) {
        throw new Error('Empty JSONL line');
    }
    const parsed = JSON.parse(trimmed);
    return exports.EngineMessageSchema.parse(parsed);
}
