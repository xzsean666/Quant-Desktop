import { z } from 'zod';
import { ISODateStringSchema } from '@quant/shared';
import {
  EngineProfileSchema,
  VnpyGatewayManifestSchema,
  VnpyGatewayConfigSchema,
} from './manifest';

export const ENGINE_PROTOCOL_VERSION = '1.0.0';

// Command Types
export const EngineCommandTypeSchema = z.enum([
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
export type EngineCommandType = z.infer<typeof EngineCommandTypeSchema>;

// Generic Command Envelope
export const EngineCommandSchema = z.object({
  request_id: z.string().min(1),
  command: EngineCommandTypeSchema,
  timestamp: ISODateStringSchema,
  payload: z.record(z.unknown()).default({}),
}).strict();
export type EngineCommand = z.infer<typeof EngineCommandSchema>;

// Specific Command Payloads
export const HealthCommandPayloadSchema = z.object({}).strict();

export const ProbeGatewayPayloadSchema = z.object({
  gateway_id: z.string().min(1),
  environment: z.enum(['DEMO', 'LIVE', 'TEST']),
  endpoint_name: z.string().optional(),
  fields: z.record(z.unknown()),
}).strict();

export const ConnectCommandPayloadSchema = z.object({
  profile: EngineProfileSchema,
  config: VnpyGatewayConfigSchema,
  resolved_secrets: z.record(z.string()).optional(),
}).strict();

export const DisconnectCommandPayloadSchema = z.object({
  gateway_id: z.string().min(1),
  config_id: z.string().optional(),
}).strict();

export const StartStrategyPayloadSchema = z.object({
  strategy_id: z.string().min(1),
  run_id: z.string().min(1),
  class_name: z.string().min(1),
  script_content: z.string().min(1),
  parameters: z.record(z.union([z.string(), z.number(), z.boolean()])),
  gateway_config_id: z.string().optional(),
  mode: z.enum(['DEMO', 'DRY_RUN', 'LIVE']),
}).strict();

export const StopStrategyPayloadSchema = z.object({
  strategy_id: z.string().min(1),
  run_id: z.string().min(1),
}).strict();

export const RunBacktestPayloadSchema = z.object({
  strategy_id: z.string().min(1),
  class_name: z.string().min(1),
  script_content: z.string().min(1),
  parameters: z.record(z.union([z.string(), z.number(), z.boolean()])),
  symbol: z.string().min(1),
  exchange: z.string().min(1),
  start_date: z.string().min(1),
  end_date: z.string().min(1),
  interval: z.string().default('1m'),
  rate: z.number().nonnegative().default(0.0001),
  slippage: z.number().nonnegative().default(0),
  size: z.number().positive().default(1),
  capital: z.number().positive().default(1000000),
  dataset_id: z.string().optional(),
}).strict();

export const SubscribePayloadSchema = z.object({
  symbol: z.string().min(1),
  exchange: z.string().min(1),
  gateway_id: z.string().optional(),
}).strict();

export const ShutdownPayloadSchema = z.object({
  timeout_ms: z.number().int().positive().default(5000),
  reason: z.string().optional(),
}).strict();

// Event / Response Message Types
export const EngineMessageTypeSchema = z.enum([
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
export type EngineMessageType = z.infer<typeof EngineMessageTypeSchema>;

export const EngineMessageSchema = z.object({
  type: EngineMessageTypeSchema,
  protocol_version: z.string().default(ENGINE_PROTOCOL_VERSION),
  occurred_at: z.string(),
  request_id: z.string().nullable().optional(),
  event_id: z.string().nullable().optional(),
  mode: z.enum(['DEMO', 'DRY_RUN', 'LIVE', 'NONE']).default('NONE'),
  payload: z.record(z.unknown()),
}).strict();
export type EngineMessage = z.infer<typeof EngineMessageSchema>;

// Specific Response / Event Payloads
export const HelloPayloadSchema = z.object({
  protocol_version: z.string(),
  runtime_id: z.string(),
  python_version: z.string(),
  vnpy_version: z.string(),
  gateway_ids: z.array(z.string()),
  strategy_apps: z.array(z.string()),
  backtest_apps: z.array(z.string()),
  capabilities: z.record(z.boolean()),
}).strict();

export const HealthResponsePayloadSchema = z.object({
  ok: z.boolean(),
  runtime_id: z.string(),
  python_version: z.string(),
  vnpy_version: z.string(),
  gateways: z.array(VnpyGatewayManifestSchema),
  paper_account_ready: z.boolean(),
  backtester_ready: z.boolean(),
  errors: z.array(z.string()).optional(),
}).strict();

export const ProbeResultPayloadSchema = z.object({
  gateway_id: z.string(),
  ok: z.boolean(),
  overall_status: z.enum(['CONNECTED', 'DEGRADED', 'FAILED']),
  channels: z.object({
    transport: z.object({ state: z.string(), latency_ms: z.number() }),
    market_data: z.object({ state: z.string(), latency_ms: z.number() }),
    trading: z.object({ state: z.string(), latency_ms: z.number() }),
    account: z.object({ state: z.string(), latency_ms: z.number() }),
  }),
  latency_ms: z.number(),
  redacted_account_id: z.string().optional(),
  diagnostics: z.array(z.object({
    level: z.enum(['INFO', 'WARN', 'ERROR']),
    message: z.string(),
    timestamp: ISODateStringSchema,
  })).optional(),
}).strict();

export const BacktestResultPayloadSchema = z.object({
  strategy_id: z.string(),
  total_trades: z.number(),
  winning_trades: z.number(),
  losing_trades: z.number(),
  win_rate: z.number(),
  total_return: z.number(),
  annual_return: z.number(),
  sharpe_ratio: z.number(),
  max_drawdown: z.number(),
  total_commission: z.number(),
  capital: z.number(),
  end_balance: z.number(),
  pnl_series: z.array(z.object({
    date: z.string(),
    balance: z.number(),
    drawdown: z.number(),
  })),
  trades: z.array(z.object({
    trade_id: z.string(),
    symbol: z.string(),
    direction: z.string(),
    offset: z.string(),
    price: z.number(),
    volume: z.number(),
    time: z.string(),
    pnl: z.number().optional(),
  })),
}).strict();

/**
 * Format an engine command to a newline-terminated JSONL string.
 */
export function formatCommand(command: EngineCommand): string {
  return JSON.stringify(command) + '\n';
}

/**
 * Parse an incoming JSONL line from engine stdout.
 */
export function parseEngineMessage(line: string): EngineMessage {
  const trimmed = line.trim();
  if (!trimmed) {
    throw new Error('Empty JSONL line');
  }
  const parsed = JSON.parse(trimmed);
  return EngineMessageSchema.parse(parsed);
}
