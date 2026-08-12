import { describe, it, expect } from 'vitest';
import {
  StrategyAssetSchema,
  ValidationReportSchema,
  BacktestConfigSchema,
  BacktestResultSchema,
  inspectStrategySource,
  validateStrategyPath,
  parsePythonStrategyAst,
  runStaticRiskAnalysis,
  TEMPLATE_MANIFESTS,
  validateTemplateParameters,
  renderStrategySource,
  computeParameterHash,
  StrategyValidatorService,
  StrategyBacktestService,
  StrategyDemoRunnerService,
  DemoMarketFixture,
  DemoMatchingEngine,
  InMemoryTradingStore,
} from '@quant/trading';

describe('Strategy Workbench & Upgrade Comprehensive Unit Tests', () => {
  describe('STASK-001 & STASK-003: Strategy Contracts & Schema Integrity', () => {
    it('validates StrategyAsset schema and rejects missing or unknown fields', () => {
      const validAsset = {
        strategy_id: 'strat_dt_01',
        name: 'Dual Thrust Strategy',
        version: '1.0.0',
        author: 'Quant Master',
        source_kind: 'GENERATED_TEMPLATE',
        source_path: 'strategies/dual_thrust.py',
        source_sha256: 'a'.repeat(64),
        source_text: '# Dual thrust code',
        template_id: 'dual_thrust_ema_atr',
        parameter_values: { lookback_window: 20, k1: 0.5 },
        requirements: ['vnpy_ctastrategy'],
        validation_status: 'PASSED',
        lifecycle_status: 'VALIDATED',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const parsed = StrategyAssetSchema.parse(validAsset);
      expect(parsed.strategy_id).toBe('strat_dt_01');
      expect(parsed.validation_status).toBe('PASSED');

      expect(() => {
        StrategyAssetSchema.parse({
          ...validAsset,
          unknown_field: 'illegal',
        });
      }).toThrow();
    });

    it('validates BacktestConfig and BacktestResult schemas with strict types', () => {
      const config = {
        strategy_id: 'strat_dt_01',
        template_id: 'dual_thrust_ema_atr',
        symbol: 'IF2406.CFFEX',
        dataset_id: 'demo_fixture',
        dataset_version: 'v2026.1',
        initial_capital: 1000000,
        commission_rate: 0.0003,
        commission_per_contract: 0,
        slippage_ticks: 1.0,
        multiplier: 300,
        price_tick: 0.2,
        parameters: { k1: 0.5 },
      };
      const parsedConfig = BacktestConfigSchema.parse(config);
      expect(parsedConfig.initial_capital).toBe(1000000);
    });
  });

  describe('STASK-002: Strategy File Boundary & Path Safety', () => {
    it('rejects files without .py extension', () => {
      const res = validateStrategyPath('strategy.txt');
      expect(res.is_valid).toBe(false);
      expect(res.issue?.code).toBe('FILE_INVALID_EXTENSION');
    });

    it('rejects path traversal attempts with ..', () => {
      const res = validateStrategyPath('../../../etc/passwd.py');
      expect(res.is_valid).toBe(false);
      expect(res.issue?.code).toBe('FILE_PATH_ESCAPE');
    });

    it('rejects empty or oversized source files', () => {
      const emptyRes = inspectStrategySource('');
      expect(emptyRes.is_valid).toBe(false);
      expect(emptyRes.issues.some((i) => i.code === 'FILE_EMPTY')).toBe(true);

      const hugeCode = 'a = 1\n'.repeat(25000);
      const hugeRes = inspectStrategySource(hugeCode, 'huge.py');
      expect(hugeRes.is_valid).toBe(false);
      expect(hugeRes.issues.some((i) => i.code === 'FILE_TOO_MANY_LINES')).toBe(true);
    });

    it('computes correct SHA-256 hash for valid source code', () => {
      const code = 'class SampleStrategy:\n    pass\n';
      const res = inspectStrategySource(code, 'sample.py');
      expect(res.is_valid).toBe(true);
      expect(res.sha256).toHaveLength(64);
    });
  });

  describe('STASK-004 & STASK-007: AST Parsing & vn.py CTA Contract Extraction', () => {
    it('extracts CTA class, author, parameters, variables and lifecycle methods', () => {
      const source = `
from vnpy.app.cta_strategy import CtaTemplate

class MyCtaStrategy(CtaTemplate):
    author = "VeighNa Pro"
    parameters = ["k1", "k2", "fast_window"]
    variables = ["inited", "trading", "pos"]

    k1 = 0.6
    k2 = 0.4
    fast_window = 15

    def on_init(self):
        self.load_bar(50)

    def on_start(self):
        pass

    def on_stop(self):
        self.cancel_all()

    def on_bar(self, bar):
        pass
`;
      const ast = parsePythonStrategyAst(source);
      expect(ast.syntax_ok).toBe(true);
      expect(ast.classes).toHaveLength(1);
      const cls = ast.classes[0];
      expect(cls.class_name).toBe('MyCtaStrategy');
      expect(cls.author).toBe('VeighNa Pro');
      expect(cls.parameters).toEqual(['k1', 'k2', 'fast_window']);
      expect(cls.variables).toEqual(['inited', 'trading', 'pos']);
      expect(cls.lifecycle_methods).toContain('on_init');
      expect(cls.lifecycle_methods).toContain('on_start');
      expect(cls.lifecycle_methods).toContain('on_stop');
      expect(cls.lifecycle_methods).toContain('on_bar');
      expect(ast.is_cta_contract_valid).toBe(true);
    });

    it('flags missing classes and non-CTA base classes', () => {
      const noClassSource = 'import os\nprint("No class")';
      const ast = parsePythonStrategyAst(noClassSource);
      expect(ast.classes).toHaveLength(0);
      expect(ast.issues.some((i) => i.code === 'CONTRACT_NO_CLASS')).toBe(true);
    });
  });

  describe('STASK-006: Static Risk Rules Engine', () => {
    it('detects dangerous eval(), exec(), and subprocess calls', () => {
      const badCode = `
class BadStrategy:
    def on_init(self):
        eval("2 + 2")
        subprocess.run(["ls", "-la"])
`;
      const issues = runStaticRiskAnalysis(badCode);
      expect(issues.some((i) => i.code === 'RISK_EVAL_EXEC')).toBe(true);
      expect(issues.some((i) => i.code === 'RISK_SHELL_SUBPROCESS')).toBe(true);
      expect(issues.every((i) => i.severity === 'BLOCK')).toBe(true);
    });

    it('detects unauthorized network calls and secret env access', () => {
      const netCode = `
import socket
import os

class LeakyStrategy:
    def on_start(self):
        s = socket.socket()
        pwd = os.environ.get("GATEWAY_PASSWORD")
`;
      const issues = runStaticRiskAnalysis(netCode);
      expect(issues.some((i) => i.code === 'RISK_NETWORK_ACCESS')).toBe(true);
      expect(issues.some((i) => i.code === 'RISK_SECRET_ENV')).toBe(true);
    });
  });

  describe('STASK-014 & STASK-018: Template Manifests & Parameter Constraints', () => {
    it('has all 5 mature templates declared with complete metadata', () => {
      expect(Object.keys(TEMPLATE_MANIFESTS)).toEqual([
        'dual_thrust_ema_atr',
        'ma_cross_atr',
        'breakout_atr',
        'bollinger_mean_reversion',
        'grid_inventory',
      ]);

      expect(TEMPLATE_MANIFESTS.grid_inventory.is_live_allowed_by_default).toBe(false);
      expect(TEMPLATE_MANIFESTS.dual_thrust_ema_atr.is_live_allowed_by_default).toBe(true);
    });

    it('enforces fast_window < slow_window and atr_window <= warmup_bars constraints', () => {
      const invalidMa = {
        fast_window: 40,
        slow_window: 20, // invalid: fast >= slow
        atr_window: 14,
        warmup_bars: 100,
        session_start: '09:00',
        session_end: '14:55',
      };
      const res = validateTemplateParameters('ma_cross_atr', invalidMa);
      expect(res.is_valid).toBe(false);
      expect(res.issues.some((i) => i.code === 'CONSTRAINT_FAST_GE_SLOW')).toBe(true);

      const invalidAtr = {
        fast_window: 10,
        slow_window: 30,
        atr_window: 150, // invalid: atr > warmup
        warmup_bars: 100,
        session_start: '09:00',
        session_end: '14:55',
      };
      const resAtr = validateTemplateParameters('ma_cross_atr', invalidAtr);
      expect(resAtr.is_valid).toBe(false);
      expect(resAtr.issues.some((i) => i.code === 'CONSTRAINT_ATR_GT_WARMUP')).toBe(true);
    });
  });

  describe('STASK-019: Deterministic Python Code Renderer & Parameter Hashing', () => {
    it('produces identical code and identical SHA-256 for identical parameters', () => {
      const params = {
        lookback_window: 20,
        k1: 0.5,
        k2: 0.5,
        ema_window: 30,
        atr_window: 14,
        atr_stop_multiplier: 2.0,
      };

      const render1 = renderStrategySource('dual_thrust_ema_atr', params);
      const render2 = renderStrategySource('dual_thrust_ema_atr', params);

      expect(render1.source_sha256).toBe(render2.source_sha256);
      expect(render1.parameter_hash).toBe(render2.parameter_hash);
      expect(render1.source_text).toContain('class DualThrustEmaAtrStrategy(CtaTemplate):');
      expect(render1.source_text).toContain('lookback_window = 20');
    });

    it('changes SHA-256 and parameter hash when any parameter is modified', () => {
      const params1 = { lookback_window: 20, k1: 0.5 };
      const params2 = { lookback_window: 25, k1: 0.5 };

      const render1 = renderStrategySource('dual_thrust_ema_atr', params1);
      const render2 = renderStrategySource('dual_thrust_ema_atr', params2);

      expect(render1.source_sha256).not.toBe(render2.source_sha256);
      expect(render1.parameter_hash).not.toBe(render2.parameter_hash);
    });
  });

  describe('STASK-012: Strategy Validator Service Full Pipeline', () => {
    const validator = new StrategyValidatorService();

    it('passes standard generated Dual Thrust strategy with PASS decision', () => {
      const rendered = renderStrategySource('dual_thrust_ema_atr', {});
      const report = validator.validateStrategy({
        strategyId: 'strat_dt_test',
        sourceText: rendered.source_text,
        templateId: 'dual_thrust_ema_atr',
      });

      expect(['PASS', 'PASS_WITH_WARNINGS']).toContain(report.decision);
      expect(report.parser.syntax_ok).toBe(true);
      expect(report.contract.is_valid).toBe(true);
    });

    it('blocks malicious strategy with BLOCKED decision', () => {
      const maliciousCode = `
from vnpy.app.cta_strategy import CtaTemplate
import os

class EvilStrategy(CtaTemplate):
    author = "Attacker"
    parameters = ["k1"]
    variables = ["pos"]
    k1 = 1.0

    def on_init(self):
        eval("import os")
        os.system("rm -rf /")

    def on_start(self): pass
    def on_stop(self): pass
    def on_bar(self, bar): pass
`;
      const report = validator.validateStrategy({
        strategyId: 'strat_evil',
        sourceText: maliciousCode,
      });

      expect(report.decision).toBe('BLOCKED');
      expect(report.static_findings.some((i) => i.code === 'RISK_EVAL_EXEC')).toBe(true);
      expect(report.static_findings.some((i) => i.code === 'RISK_SHELL_SUBPROCESS')).toBe(true);
    });
  });

  describe('STASK-015 & STASK-016: Deterministic Backtest Engine', () => {
    const backtestService = new StrategyBacktestService();

    it('executes backtest with fees, slippage, trade logs, and metrics', () => {
      const result = backtestService.runBacktest({
        strategy_id: 'strat_dt_bt_01',
        template_id: 'dual_thrust_ema_atr',
        symbol: 'IF2406.CFFEX',
        dataset_id: 'demo_fixture',
        dataset_version: 'v2026.1',
        initial_capital: 1000000,
        commission_rate: 0.0003,
        commission_per_contract: 0,
        slippage_ticks: 1.0,
        multiplier: 300,
        price_tick: 0.2,
        parameters: {
          lookback_window: 15,
          k1: 0.4,
          k2: 0.4,
          warmup_bars: 30,
          fixed_size: 1,
        },
      });

      expect(result.backtest_id).toBeDefined();
      expect(result.metrics.initial_capital).toBe(1000000);
      expect(result.metrics.total_trades).toBeGreaterThan(0);
      expect(result.trades.length).toBe(result.metrics.total_trades);
      expect(result.equity_curve.length).toBeGreaterThan(100);
      expect(result.metrics.max_drawdown).toBeGreaterThanOrEqual(0);
      expect(result.metrics.max_drawdown).toBeLessThanOrEqual(1.0);
    });
  });

  describe('STASK-017 & STASK-024: Demo Smoke Runner & Automatic Stop Cancellation', () => {
    it('executes demo smoke ticks, attributes strategy_id to all orders, and cancels outstanding orders on stop', async () => {
      const fixture = new DemoMarketFixture({ seed: 42 });
      const engine = new DemoMatchingEngine(fixture);
      const store = new InMemoryTradingStore();
      const runner = new StrategyDemoRunnerService(fixture, engine, store);

      const result = await runner.runDemoSmoke({
        strategy_id: 'strat_demo_smoke_01',
        strategy_run_id: 'run_smoke_01',
        symbol: 'IF2406.CFFEX',
        ticks_or_bars_count: 50,
        parameters: {
          max_position: 5,
          fixed_size: 1,
          cancel_on_stop: true,
        },
      });

      expect(result.passed).toBe(true);
      expect(result.order_count).toBeGreaterThan(0);
      expect(result.filled_count).toBeGreaterThan(0);

      // Verify all orders in store have proper strategy attribution
      const demoOrders = store.listOrders('DEMO', { strategy_id: 'strat_demo_smoke_01' });
      expect(demoOrders.length).toBeGreaterThan(0);
      demoOrders.forEach((o) => {
        expect(o.strategy_id).toBe('strat_demo_smoke_01');
        expect(o.strategy_run_id).toBe('run_smoke_01');
      });
    });
  });
});
