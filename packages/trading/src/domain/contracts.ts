import { z } from 'zod';
import { ISODateStringSchema } from '@quant/shared';

// Mode & Status Enums
export const SessionModeSchema = z.enum(['DEMO', 'DRY_RUN', 'LIVE']);
export type SessionMode = z.infer<typeof SessionModeSchema>;

export const ConnectionStateSchema = z.enum([
  'DRAFT',
  'TESTING',
  'CONNECTED',
  'DEGRADED',
  'DISCONNECTING',
  'DISCONNECTED',
]);
export type ConnectionState = z.infer<typeof ConnectionStateSchema>;

export const ChannelStateSchema = z.enum([
  'DISCONNECTED',
  'CONNECTING',
  'HEALTHY',
  'DEGRADED',
  'FAILED',
]);
export type ChannelState = z.infer<typeof ChannelStateSchema>;

export const ChannelHealthSchema = z.object({
  state: ChannelStateSchema,
  last_updated_at: ISODateStringSchema,
  latency_ms: z.number().int().nonnegative(),
  error_code: z.string().optional(),
  message: z.string().optional(),
}).strict();
export type ChannelHealth = z.infer<typeof ChannelHealthSchema>;

export const SubChannelHealthSchema = z.object({
  transport: ChannelHealthSchema,
  market_data: ChannelHealthSchema,
  trading: ChannelHealthSchema,
  account: ChannelHealthSchema,
}).strict();
export type SubChannelHealth = z.infer<typeof SubChannelHealthSchema>;

// Instrument
export const InstrumentTypeSchema = z.enum(['STOCK', 'FUTURE', 'OPTION', 'INDEX', 'ETF']);
export type InstrumentType = z.infer<typeof InstrumentTypeSchema>;

export const InstrumentSchema = z.object({
  symbol: z.string().min(1),
  gateway_symbol: z.string().min(1),
  exchange: z.string().min(1),
  name: z.string().min(1),
  type: InstrumentTypeSchema,
  currency: z.string().min(1).default('CNY'),
  multiplier: z.number().positive(),
  price_tick: z.number().positive(),
  min_volume: z.number().positive(),
  max_volume: z.number().positive(),
  is_active: z.boolean().default(true),
}).strict();
export type Instrument = z.infer<typeof InstrumentSchema>;

// Tick
export const DepthLevelSchema = z.object({
  price: z.number().nonnegative(),
  volume: z.number().nonnegative(),
}).strict();
export type DepthLevel = z.infer<typeof DepthLevelSchema>;

export const TickSchema = z.object({
  symbol: z.string().min(1),
  gateway_symbol: z.string().min(1),
  timestamp: ISODateStringSchema,
  market_timezone: z.string().min(1).default('Asia/Shanghai'),
  last_price: z.number().nonnegative(),
  open_price: z.number().nonnegative(),
  high_price: z.number().nonnegative(),
  low_price: z.number().nonnegative(),
  volume: z.number().nonnegative(),
  turnover: z.number().nonnegative(),
  open_interest: z.number().nonnegative().default(0),
  bid_price_1: z.number().nonnegative().default(0),
  bid_volume_1: z.number().nonnegative().default(0),
  ask_price_1: z.number().nonnegative().default(0),
  ask_volume_1: z.number().nonnegative().default(0),
  bid_depth: z.array(DepthLevelSchema).optional(),
  ask_depth: z.array(DepthLevelSchema).optional(),
  source: z.string().min(1),
  is_stale: z.boolean().default(false),
}).strict();
export type Tick = z.infer<typeof TickSchema>;

// Bar
export const BarAdjustmentSchema = z.enum(['NONE', 'PRE', 'POST']);
export type BarAdjustment = z.infer<typeof BarAdjustmentSchema>;

export const BarSchema = z.object({
  symbol: z.string().min(1),
  gateway_symbol: z.string().min(1),
  interval: z.string().min(1),
  open: z.number().nonnegative(),
  high: z.number().nonnegative(),
  low: z.number().nonnegative(),
  close: z.number().nonnegative(),
  volume: z.number().nonnegative(),
  turnover: z.number().nonnegative().default(0),
  bar_start: ISODateStringSchema,
  bar_end: ISODateStringSchema,
  timezone: z.string().min(1).default('Asia/Shanghai'),
  adjustment: BarAdjustmentSchema.default('NONE'),
  source: z.string().min(1),
  is_final: z.boolean().default(true),
  quality_flags: z.array(z.string()).optional(),
}).strict().refine((data) => data.high >= data.low, {
  message: 'high price must be >= low price',
  path: ['high'],
}).refine((data) => data.high >= data.open && data.high >= data.close, {
  message: 'high price must be >= open and close',
  path: ['high'],
}).refine((data) => data.low <= data.open && data.low <= data.close, {
  message: 'low price must be <= open and close',
  path: ['low'],
});
export type Bar = z.infer<typeof BarSchema>;

// Order
export const OrderSideSchema = z.enum(['BUY', 'SELL']);
export type OrderSide = z.infer<typeof OrderSideSchema>;

export const OrderOffsetSchema = z.enum(['OPEN', 'CLOSE', 'CLOSE_TODAY', 'CLOSE_YESTERDAY']);
export type OrderOffset = z.infer<typeof OrderOffsetSchema>;

export const OrderTypeSchema = z.enum(['LIMIT', 'MARKET', 'FAK', 'FOK']);
export type OrderType = z.infer<typeof OrderTypeSchema>;

export const OrderStatusSchema = z.enum([
  'SUBMITTING',
  'ACCEPTED',
  'PARTIALLY_FILLED',
  'FILLED',
  'CANCELLED',
  'REJECTED',
]);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const OrderSchema = z.object({
  order_id: z.string().min(1),
  gateway_order_id: z.string().min(1),
  strategy_id: z.string().default('UNASSIGNED'),
  strategy_run_id: z.string().optional(),
  symbol: z.string().min(1),
  side: OrderSideSchema,
  offset: OrderOffsetSchema.default('OPEN'),
  order_type: OrderTypeSchema.default('LIMIT'),
  price: z.number().nonnegative().optional(),
  quantity: z.number().positive(),
  filled_quantity: z.number().nonnegative().default(0),
  status: OrderStatusSchema,
  submitted_at: ISODateStringSchema,
  updated_at: ISODateStringSchema,
  mode: SessionModeSchema,
  client_request_id: z.string().min(1),
  reject_code: z.string().optional(),
  reject_reason: z.string().optional(),
}).strict().refine((data) => data.filled_quantity <= data.quantity, {
  message: 'filled_quantity cannot exceed quantity',
  path: ['filled_quantity'],
});
export type Order = z.infer<typeof OrderSchema>;

// Trade
export const TradeSchema = z.object({
  trade_id: z.string().min(1),
  gateway_trade_id: z.string().min(1),
  order_id: z.string().min(1),
  strategy_id: z.string().default('UNASSIGNED'),
  strategy_run_id: z.string().optional(),
  symbol: z.string().min(1),
  side: OrderSideSchema,
  offset: OrderOffsetSchema.default('OPEN'),
  price: z.number().nonnegative(),
  quantity: z.number().positive(),
  fee: z.number().nonnegative().default(0),
  fee_currency: z.string().min(1).default('CNY'),
  multiplier: z.number().positive().default(1),
  traded_at: ISODateStringSchema,
  mode: SessionModeSchema,
}).strict();
export type Trade = z.infer<typeof TradeSchema>;

// Position
export const PositionDirectionSchema = z.enum(['LONG', 'SHORT', 'NET']);
export type PositionDirection = z.infer<typeof PositionDirectionSchema>;

export const PositionSchema = z.object({
  symbol: z.string().min(1),
  direction: PositionDirectionSchema,
  quantity: z.number().nonnegative(),
  today_quantity: z.number().nonnegative().optional(),
  yesterday_quantity: z.number().nonnegative().optional(),
  avg_price: z.number().nonnegative(),
  last_price: z.number().nonnegative().optional(),
  unrealized_pnl: z.number().optional(),
  as_of: ISODateStringSchema,
  source: z.string().min(1),
  mode: SessionModeSchema,
}).strict();
export type Position = z.infer<typeof PositionSchema>;

// Account Snapshot
export const AccountSnapshotSchema = z.object({
  account_id: z.string().min(1),
  balance: z.number(),
  equity: z.number(),
  available: z.number(),
  margin_used: z.number().nonnegative().default(0),
  margin_available: z.number().default(0),
  realized_pnl: z.number().default(0),
  unrealized_pnl: z.number().default(0),
  currency: z.string().min(1).default('CNY'),
  as_of: ISODateStringSchema,
  source: z.string().min(1),
  stale_after: ISODateStringSchema,
  mode: SessionModeSchema,
}).strict();
export type AccountSnapshot = z.infer<typeof AccountSnapshotSchema>;

// Strategy Run
export const StrategyStatusSchema = z.enum([
  'STOPPED',
  'STARTING',
  'RUNNING',
  'PAUSED',
  'STOPPING',
  'ERROR',
]);
export type StrategyStatus = z.infer<typeof StrategyStatusSchema>;

export const StrategyRunSchema = z.object({
  strategy_id: z.string().min(1),
  strategy_run_id: z.string().min(1),
  name: z.string().min(1),
  version: z.string().min(1),
  mode: SessionModeSchema,
  connection_id: z.string().min(1),
  status: StrategyStatusSchema,
  params: z.record(z.unknown()).default({}),
  started_at: ISODateStringSchema.optional(),
  stopped_at: ISODateStringSchema.optional(),
  today_pnl: z.number().default(0),
  cumulative_pnl: z.number().default(0),
  max_drawdown: z.number().nonnegative().default(0),
  order_count: z.number().int().nonnegative().default(0),
  last_heartbeat_at: ISODateStringSchema.optional(),
  error_message: z.string().optional(),
}).strict();
export type StrategyRun = z.infer<typeof StrategyRunSchema>;

// PnL Point
export const PriceFreshnessSchema = z.enum(['REALTIME', 'DELAYED', 'STALE', 'OFFLINE']);
export type PriceFreshness = z.infer<typeof PriceFreshnessSchema>;

export const PnlPointSchema = z.object({
  point_id: z.string().min(1),
  mode: SessionModeSchema,
  connection_id: z.string().min(1),
  strategy_id: z.string().default('UNASSIGNED'),
  strategy_run_id: z.string().optional(),
  timestamp: ISODateStringSchema,
  equity: z.number(),
  realized_pnl: z.number(),
  unrealized_pnl: z.number(),
  total_pnl: z.number(),
  drawdown: z.number().nonnegative().default(0),
  currency: z.string().min(1).default('CNY'),
  price_freshness: PriceFreshnessSchema.default('REALTIME'),
  calculation_version: z.number().int().positive().default(1),
}).strict();
export type PnlPoint = z.infer<typeof PnlPointSchema>;

// Action Event
export const EventSeveritySchema = z.enum(['INFO', 'WARNING', 'ERROR', 'CRITICAL']);
export type EventSeverity = z.infer<typeof EventSeveritySchema>;

export const EventActorSchema = z.enum(['USER', 'STRATEGY', 'SYSTEM']);
export type EventActor = z.infer<typeof EventActorSchema>;

export const ActionResultSchema = z.enum(['SUCCESS', 'FAILURE', 'PENDING']);
export type ActionResult = z.infer<typeof ActionResultSchema>;

export const ActionEventSchema = z.object({
  event_id: z.string().min(1),
  occurred_at: ISODateStringSchema,
  mode: SessionModeSchema,
  connection_id: z.string().min(1),
  severity: EventSeveritySchema,
  actor: EventActorSchema,
  action_type: z.string().min(1),
  result: ActionResultSchema,
  message: z.string().min(1),
  strategy_id: z.string().optional(),
  strategy_run_id: z.string().optional(),
  order_id: z.string().optional(),
  trade_id: z.string().optional(),
  request_id: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
}).strict();
export type ActionEvent = z.infer<typeof ActionEventSchema>;
