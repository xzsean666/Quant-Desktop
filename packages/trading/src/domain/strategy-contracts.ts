import { z } from 'zod';
import { ISODateStringSchema } from '@quant/shared';
import { SessionModeSchema, OrderSideSchema, OrderOffsetSchema } from './contracts';

// Strategy Source Kind
export const StrategySourceKindSchema = z.enum(['IMPORTED_PYTHON', 'GENERATED_TEMPLATE']);
export type StrategySourceKind = z.infer<typeof StrategySourceKindSchema>;

// Strategy Validation Status
export const StrategyValidationStatusSchema = z.enum([
  'NOT_CHECKED',
  'PASSED',
  'FAILED',
  'BLOCKED',
]);
export type StrategyValidationStatus = z.infer<typeof StrategyValidationStatusSchema>;

// Strategy Lifecycle Status
export const StrategyLifecycleStatusSchema = z.enum([
  'DRAFT',
  'VALIDATED',
  'BACKTESTED',
  'DEMO_READY',
  'RUNNING',
  'STOPPED',
  'ERROR',
]);
export type StrategyLifecycleStatus = z.infer<typeof StrategyLifecycleStatusSchema>;

// Strategy Validation Issue Severity
export const ValidationSeveritySchema = z.enum(['INFO', 'WARNING', 'ERROR', 'BLOCK']);
export type ValidationSeverity = z.infer<typeof ValidationSeveritySchema>;

// Strategy Validation Decision
export const ValidationDecisionSchema = z.enum([
  'PASS',
  'PASS_WITH_WARNINGS',
  'FAIL',
  'BLOCKED',
]);
export type ValidationDecision = z.infer<typeof ValidationDecisionSchema>;

// Validation Issue
export const ValidationIssueSchema = z.object({
  code: z.string().min(1),
  severity: ValidationSeveritySchema,
  location: z.object({
    line: z.number().int().positive().optional(),
    column: z.number().int().nonnegative().optional(),
  }).optional(),
  message: z.string().min(1),
  remediation: z.string().optional(),
}).strict();
export type ValidationIssue = z.infer<typeof ValidationIssueSchema>;

// Dataset Version Reference
export const DatasetVersionRefSchema = z.object({
  dataset_id: z.string().min(1),
  version: z.string().min(1),
  checksum: z.string().min(1),
  timezone: z.string().default('Asia/Shanghai'),
  adjustment: z.enum(['NONE', 'PRE', 'POST']).default('NONE'),
}).strict();
export type DatasetVersionRef = z.infer<typeof DatasetVersionRefSchema>;

// Parameter Snapshot
export const ParameterSnapshotSchema = z.object({
  schema_version: z.string().default('strategy-params.v1'),
  template_id: z.string().min(1),
  values: z.record(z.unknown()),
  parameter_hash: z.string().min(1),
}).strict();
export type ParameterSnapshot = z.infer<typeof ParameterSnapshotSchema>;

// Generator Version
export const GeneratorVersionSchema = z.object({
  version: z.string().min(1),
  release_date: ISODateStringSchema,
}).strict();
export type GeneratorVersion = z.infer<typeof GeneratorVersionSchema>;

// Full Strategy Asset
export const StrategyAssetSchema = z.object({
  strategy_id: z.string().min(1),
  name: z.string().min(1),
  version: z.string().min(1),
  author: z.string().min(1),
  source_kind: StrategySourceKindSchema,
  source_path: z.string().min(1),
  source_sha256: z.string().min(1),
  source_text: z.string(),
  template_id: z.string().optional(),
  parameter_values: z.record(z.unknown()).default({}),
  requirements: z.array(z.string()).default([]),
  validation_status: StrategyValidationStatusSchema.default('NOT_CHECKED'),
  lifecycle_status: StrategyLifecycleStatusSchema.default('DRAFT'),
  created_at: ISODateStringSchema,
  updated_at: ISODateStringSchema,
}).strict();
export type StrategyAsset = z.infer<typeof StrategyAssetSchema>;

// Full Validation Report
export const ValidationReportSchema = z.object({
  validation_id: z.string().min(1),
  strategy_id: z.string().min(1),
  source_sha256: z.string().min(1),
  parameter_hash: z.string().min(1),
  parser: z.object({
    syntax_ok: z.boolean(),
    python_version: z.string(),
    line_count: z.number().int().nonnegative(),
    class_name: z.string().optional(),
  }).strict(),
  contract: z.object({
    adapter: z.string(),
    class_name: z.string().optional(),
    lifecycle_methods: z.array(z.string()),
    parameters: z.array(z.string()),
    variables: z.array(z.string()),
    is_valid: z.boolean(),
  }).strict(),
  imports: z.object({
    declared: z.array(z.string()),
    resolved: z.array(z.string()),
    blocked: z.array(z.string()),
    dynamic: z.array(z.string()),
  }).strict(),
  static_findings: z.array(ValidationIssueSchema),
  tests: z.object({
    collected: z.number().int().nonnegative(),
    passed: z.number().int().nonnegative(),
    failed: z.number().int().nonnegative(),
    skipped: z.number().int().nonnegative(),
    duration_ms: z.number().nonnegative(),
  }).strict().optional(),
  backtest: z.object({
    dataset_id: z.string(),
    dataset_version: z.string(),
    total_trades: z.number().int().nonnegative(),
    total_return: z.number(),
    max_drawdown: z.number().nonnegative(),
    sharpe_ratio: z.number(),
    warnings: z.array(z.string()),
  }).strict().optional(),
  demo_smoke: z.object({
    order_count: z.number().int().nonnegative(),
    filled_count: z.number().int().nonnegative(),
    rejected_count: z.number().int().nonnegative(),
    max_position: z.number().nonnegative(),
    duration_ms: z.number().nonnegative(),
    passed: z.boolean(),
  }).strict().optional(),
  decision: ValidationDecisionSchema,
  timestamp: ISODateStringSchema,
}).strict();
export type ValidationReport = z.infer<typeof ValidationReportSchema>;

// Backtest Contracts
export const BacktestConfigSchema = z.object({
  strategy_id: z.string().min(1),
  template_id: z.string().optional(),
  symbol: z.string().min(1),
  dataset_id: z.string().default('demo_fixture_cffex_shfe'),
  dataset_version: z.string().default('v2026.1'),
  start_time: ISODateStringSchema.optional(),
  end_time: ISODateStringSchema.optional(),
  initial_capital: z.number().positive().default(1000000),
  commission_rate: z.number().nonnegative().default(0.0003),
  commission_per_contract: z.number().nonnegative().default(0),
  slippage_ticks: z.number().nonnegative().default(1.0),
  multiplier: z.number().positive().default(300),
  price_tick: z.number().positive().default(0.2),
  parameters: z.record(z.unknown()).default({}),
}).strict();
export type BacktestConfig = z.infer<typeof BacktestConfigSchema>;

export const BacktestTradeSchema = z.object({
  trade_id: z.string().min(1),
  symbol: z.string().min(1),
  side: OrderSideSchema,
  offset: OrderOffsetSchema.default('OPEN'),
  price: z.number().nonnegative(),
  quantity: z.number().positive(),
  pnl: z.number(),
  fee: z.number().nonnegative(),
  entry_time: ISODateStringSchema,
  exit_time: ISODateStringSchema.optional(),
  bars_held: z.number().int().nonnegative().default(0),
  reason: z.string().default('SIGNAL'),
}).strict();
export type BacktestTrade = z.infer<typeof BacktestTradeSchema>;

export const BacktestMetricsSchema = z.object({
  initial_capital: z.number().positive(),
  final_equity: z.number(),
  total_pnl: z.number(),
  total_return: z.number(),
  annualized_return: z.number(),
  total_trades: z.number().int().nonnegative(),
  winning_trades: z.number().int().nonnegative(),
  losing_trades: z.number().int().nonnegative(),
  win_rate: z.number().min(0).max(1),
  profit_factor: z.number().nonnegative(),
  max_drawdown: z.number().min(0).max(1),
  max_drawdown_amount: z.number().nonnegative(),
  sharpe_ratio: z.number(),
  sortino_ratio: z.number(),
  calmar_ratio: z.number(),
  avg_trade_pnl: z.number(),
  max_consecutive_losses: z.number().int().nonnegative(),
  warnings: z.array(z.string()).default([]),
}).strict();
export type BacktestMetrics = z.infer<typeof BacktestMetricsSchema>;

export const BacktestEquityPointSchema = z.object({
  timestamp: ISODateStringSchema,
  equity: z.number(),
  drawdown: z.number().nonnegative(),
  pnl: z.number(),
}).strict();
export type BacktestEquityPoint = z.infer<typeof BacktestEquityPointSchema>;

export const BacktestResultSchema = z.object({
  backtest_id: z.string().min(1),
  strategy_id: z.string().min(1),
  parameter_hash: z.string().min(1),
  dataset_version_ref: DatasetVersionRefSchema,
  config: BacktestConfigSchema,
  metrics: BacktestMetricsSchema,
  trades: z.array(BacktestTradeSchema),
  equity_curve: z.array(BacktestEquityPointSchema),
  executed_at: ISODateStringSchema,
}).strict();
export type BacktestResult = z.infer<typeof BacktestResultSchema>;

// Demo Smoke Run Config & Result
export const DemoRunConfigSchema = z.object({
  strategy_id: z.string().min(1),
  strategy_run_id: z.string().min(1),
  symbol: z.string().min(1),
  ticks_or_bars_count: z.number().int().positive().default(50),
  parameters: z.record(z.unknown()).default({}),
}).strict();
export type DemoRunConfig = z.infer<typeof DemoRunConfigSchema>;

export const DemoRunResultSchema = z.object({
  strategy_id: z.string().min(1),
  strategy_run_id: z.string().min(1),
  order_count: z.number().int().nonnegative(),
  filled_count: z.number().int().nonnegative(),
  cancelled_count: z.number().int().nonnegative(),
  rejected_count: z.number().int().nonnegative(),
  realized_pnl: z.number(),
  unrealized_pnl: z.number(),
  max_position: z.number().nonnegative(),
  events_count: z.number().int().nonnegative(),
  passed: z.boolean(),
  duration_ms: z.number().nonnegative(),
  executed_at: ISODateStringSchema,
}).strict();
export type DemoRunResult = z.infer<typeof DemoRunResultSchema>;
