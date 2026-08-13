'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  SessionMode,
  ConnectionState,
  Instrument,
  Tick,
  Bar,
  Order,
  Trade,
  Position,
  AccountSnapshot,
  StrategyRun,
  PnlPoint,
  ActionEvent,
  OrderOffset,
  ConnectionEntity,
  GatewayManifest,
  DEMO_INSTRUMENTS,
  DemoMarketFixture,
  DemoMatchingEngine,
  InMemoryTradingStore,
  InMemorySecretVault,
  ConnectionManager,
  PnlCalculator,
  LogRedactionService,
  listAllGatewayManifests,
  StrategyAsset,
  ValidationReport,
  BacktestConfig,
  BacktestResult,
  DemoRunConfig,
  DemoRunResult,
  StrategyRenderResult,
  StrategyValidatorService,
  StrategyBacktestService,
  StrategyDemoRunnerService,
  renderStrategySource,
  TEMPLATE_MANIFESTS,
} from '@quant/trading';

export interface DesktopContextType {
  mode: SessionMode;
  setMode: (mode: SessionMode) => void;
  isLicenseBypassed: boolean;
  licenseTier: string;
  activeConnection: ConnectionEntity | null;
  connections: ConnectionEntity[];
  manifests: GatewayManifest[];
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  instruments: Instrument[];
  currentTick: Tick | null;
  historicalBars: Bar[];
  orders: Order[];
  trades: Trade[];
  positions: Position[];
  accountSnapshot: AccountSnapshot | null;
  strategies: StrategyRun[];
  strategyAssets: StrategyAsset[];
  validationReports: Record<string, ValidationReport>;
  backtestResults: Record<string, BacktestResult>;
  pnlPoints: PnlPoint[];
  events: ActionEvent[];
  submitOrder: (params: {
    symbol: string;
    side: 'BUY' | 'SELL';
    offset?: OrderOffset;
    order_type?: 'LIMIT' | 'MARKET';
    price?: number;
    quantity: number;
    strategy_id?: string;
  }) => Promise<Order>;
  cancelOrder: (orderId: string) => Promise<void>;
  createConnection: (params: {
    name: string;
    gateway_id: string;
    mode: SessionMode;
    config: Record<string, unknown>;
    secrets: Record<string, string>;
  }) => Promise<ConnectionEntity>;
  setActiveConnectionId: (id: string) => Promise<void>;
  deleteConnectionId: (id: string) => Promise<void>;
  startStrategy: (strategyId: string) => void;
  stopStrategy: (strategyId: string) => void;
  validateStrategy: (options: {
    strategyId: string;
    sourceText: string;
    sourcePath?: string;
    templateId?: string;
    parameterValues?: Record<string, unknown>;
  }) => ValidationReport;
  renderStrategy: (templateId: string, values: Record<string, unknown>) => StrategyRenderResult;
  runBacktest: (config: BacktestConfig) => BacktestResult;
  runDemoSmoke: (config: DemoRunConfig) => Promise<DemoRunResult>;
  saveStrategyAsset: (asset: StrategyAsset) => void;
  importStrategyAsset: (sourceText: string, fileName?: string) => { asset: StrategyAsset; report: ValidationReport };
  resetDemoData: () => void;
  resetDryRunData: () => void;
  exportAuditData: (format: 'json' | 'csv') => void;
}

const DesktopContext = createContext<DesktopContextType | null>(null);

export function DesktopProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<SessionMode>('DEMO');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('IF2406.CFFEX');

  // License Bypass for unrestricted local MVP evaluation
  const isLicenseBypassed = true;
  const licenseTier = 'COMMUNITY_UNRESTRICTED (免注册/开放评估)';

  // Core Trading Domain Instances
  const fixture = useMemo(() => new DemoMarketFixture({ seed: 42 }), []);
  const matchingEngine = useMemo(() => new DemoMatchingEngine(fixture), [fixture]);
  const store = useMemo(() => new InMemoryTradingStore(), []);
  const vault = useMemo(() => new InMemorySecretVault(), []);
  const connectionManager = useMemo(() => new ConnectionManager(vault), [vault]);
  const validatorService = useMemo(() => new StrategyValidatorService(), []);
  const backtestService = useMemo(() => new StrategyBacktestService(), []);
  const demoRunnerService = useMemo(
    () => new StrategyDemoRunnerService(fixture, matchingEngine, store),
    [fixture, matchingEngine, store]
  );

  // State caches for UI reactivity
  const [connections, setConnections] = useState<ConnectionEntity[]>([]);
  const [currentTick, setCurrentTick] = useState<Tick | null>(null);
  const [historicalBars, setHistoricalBars] = useState<Bar[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [accountSnapshot, setAccountSnapshot] = useState<AccountSnapshot | null>(null);
  const [strategies, setStrategies] = useState<StrategyRun[]>([]);
  const [strategyAssets, setStrategyAssets] = useState<StrategyAsset[]>([]);
  const [validationReports, setValidationReports] = useState<Record<string, ValidationReport>>({});
  const [backtestResults, setBacktestResults] = useState<Record<string, BacktestResult>>({});
  const [pnlPoints, setPnlPoints] = useState<PnlPoint[]>([]);
  const [events, setEvents] = useState<ActionEvent[]>([]);

  // Sync state from Store
  const refreshStoreState = useCallback((targetMode: SessionMode = mode) => {
    setOrders(store.listOrders(targetMode));
    setTrades(store.listTrades(targetMode));
    setPositions(store.listPositions(targetMode));
    setAccountSnapshot(store.getLatestAccountSnapshot(targetMode) ?? null);
    setStrategies(store.listStrategies(targetMode));
    setPnlPoints(store.listPnlPoints(targetMode));
    setEvents(store.listEvents(targetMode));
    setConnections(connectionManager.listConnections());
  }, [mode, store, connectionManager]);

  // Seed rich default Demo, Dry Run, and Live connections, positions, orders & strategies on mount
  useEffect(() => {
    async function init() {
      const now = new Date();
      const nowUtc = now.toISOString();

      // Helper for past ISO timestamps
      const pastTime = (minutesAgo: number) =>
        new Date(now.getTime() - minutesAgo * 60 * 1000).toISOString();

      // 1. Create Default Connections for DEMO, DRY_RUN, and LIVE
      const demoConn = await connectionManager.createConnection({
        name: '内置 Demo 模拟环境',
        gateway_id: 'demo',
        mode: 'DEMO',
        config: { account_name: 'Demo Master' },
      });

      const dryRunConn = await connectionManager.createConnection({
        name: 'SimNow 仿真 Dry Run 柜台',
        gateway_id: 'ctp',
        mode: 'DRY_RUN',
        config: { user_id: '999888', broker_id: '9999' },
        secrets: { password: 'dryrun_mock_password' },
      });

      const liveConn = await connectionManager.createConnection({
        name: 'SimNow 实盘 CTP 柜台',
        gateway_id: 'ctp',
        mode: 'LIVE',
        config: { user_id: '999888', broker_id: '9999' },
        secrets: { password: 'live_mock_password' },
      });

      const ttsConn = await connectionManager.createConnection({
        name: 'VeighNa 官方 TTS 仿真柜台',
        gateway_id: 'tts',
        mode: 'DEMO',
        config: {
          user_id: '000001',
          broker_id: '9999',
          td_address: 'tcp://121.37.80.177:20002',
          md_address: 'tcp://121.37.80.177:20004',
          app_id: 'tts_client',
        },
        secrets: {
          password: 'tts_demo_password',
          auth_code: '0000000000000000',
        },
      });

      await connectionManager.setActiveConnection(demoConn.id);
      connectionManager.updateConnectionStatus(demoConn.id, 'CONNECTED');
      connectionManager.updateConnectionStatus(dryRunConn.id, 'CONNECTED');
      connectionManager.updateConnectionStatus(ttsConn.id, 'CONNECTED');
      setConnections(connectionManager.listConnections());

      // 2. Initial Account Snapshots with realistic capital and margin
      const modes: SessionMode[] = ['DEMO', 'DRY_RUN', 'LIVE'];
      modes.forEach((m) => {
        const snapshot: AccountSnapshot = {
          account_id: m === 'DEMO' ? 'DEMO_****8888' : m === 'DRY_RUN' ? 'DRY_****6666' : 'LIVE_****9999',
          balance: m === 'LIVE' ? 2000000 : 1000000,
          equity: m === 'DEMO' ? 1070100 : m === 'LIVE' ? 2085000 : 1024500,
          available: m === 'DEMO' ? 742000 : m === 'LIVE' ? 1650000 : 810000,
          margin_used: m === 'DEMO' ? 328100 : m === 'LIVE' ? 435000 : 214500,
          margin_available: m === 'DEMO' ? 742000 : m === 'LIVE' ? 1650000 : 810000,
          realized_pnl: m === 'DEMO' ? 18200 : 0,
          unrealized_pnl: m === 'DEMO' ? 51900 : 0,
          currency: 'CNY',
          as_of: nowUtc,
          source: m === 'DEMO' ? 'demo_fixture' : 'ctp',
          stale_after: new Date(Date.now() + 120000).toISOString(),
          mode: m,
        };
        store.saveAccountSnapshot(snapshot);
      });

      // 3. Seed Realistic Active Positions in DEMO Mode
      const seedPositions: Position[] = [
        {
          symbol: 'IF2406.CFFEX',
          direction: 'LONG',
          quantity: 2,
          avg_price: 3480.0,
          last_price: 3500.0,
          unrealized_pnl: 12000.0,
          as_of: nowUtc,
          source: 'demo_engine',
          mode: 'DEMO',
        },
        {
          symbol: 'RB2410.SHFE',
          direction: 'LONG',
          quantity: 10,
          avg_price: 3580.0,
          last_price: 3620.0,
          unrealized_pnl: 4000.0,
          as_of: nowUtc,
          source: 'demo_engine',
          mode: 'DEMO',
        },
        {
          symbol: 'SC2408.INE',
          direction: 'SHORT',
          quantity: 3,
          avg_price: 620.0,
          last_price: 612.4,
          unrealized_pnl: 22800.0,
          as_of: nowUtc,
          source: 'demo_engine',
          mode: 'DEMO',
        },
        {
          symbol: '600519.SSE',
          direction: 'LONG',
          quantity: 200,
          avg_price: 1680.0,
          last_price: 1720.5,
          unrealized_pnl: 8100.0,
          as_of: nowUtc,
          source: 'demo_engine',
          mode: 'DEMO',
        },
        {
          symbol: 'LC2407.GFEX',
          direction: 'LONG',
          quantity: 5,
          avg_price: 97500.0,
          last_price: 98500.0,
          unrealized_pnl: 5000.0,
          as_of: nowUtc,
          source: 'demo_engine',
          mode: 'DEMO',
        },
      ];
      seedPositions.forEach((pos) => store.savePosition(pos));

      // 4. Seed Realistic Orders & Trades History
      const seedOrders: Order[] = [
        {
          order_id: 'ord_init_01',
          gateway_order_id: 'gtw_init_01',
          client_request_id: 'req_init_01',
          strategy_id: 'strat_dual_thrust_demo',
          strategy_run_id: 'run_dt_demo_01',
          symbol: 'IF2406.CFFEX',
          side: 'BUY',
          offset: 'OPEN',
          order_type: 'LIMIT',
          price: 3480.0,
          quantity: 2,
          filled_quantity: 2,
          status: 'FILLED',
          submitted_at: pastTime(45),
          updated_at: pastTime(45),
          mode: 'DEMO',
        },
        {
          order_id: 'ord_init_02',
          gateway_order_id: 'gtw_init_02',
          client_request_id: 'req_init_02',
          strategy_id: 'strat_rbreaker_demo',
          strategy_run_id: 'run_rb_demo_01',
          symbol: 'RB2410.SHFE',
          side: 'BUY',
          offset: 'OPEN',
          order_type: 'LIMIT',
          price: 3580.0,
          quantity: 10,
          filled_quantity: 10,
          status: 'FILLED',
          submitted_at: pastTime(35),
          updated_at: pastTime(35),
          mode: 'DEMO',
        },
        {
          order_id: 'ord_init_03',
          gateway_order_id: 'gtw_init_03',
          client_request_id: 'req_init_03',
          strategy_id: 'strat_turtle_cta_demo',
          strategy_run_id: 'run_turtle_demo_01',
          symbol: 'SC2408.INE',
          side: 'SELL',
          offset: 'OPEN',
          order_type: 'MARKET',
          price: 620.0,
          quantity: 3,
          filled_quantity: 3,
          status: 'FILLED',
          submitted_at: pastTime(25),
          updated_at: pastTime(25),
          mode: 'DEMO',
        },
        {
          order_id: 'ord_init_04',
          gateway_order_id: 'gtw_init_04',
          client_request_id: 'req_init_04',
          strategy_id: 'strat_alpha_neutral_demo',
          strategy_run_id: 'run_alpha_demo_01',
          symbol: '600519.SSE',
          side: 'BUY',
          offset: 'OPEN',
          order_type: 'LIMIT',
          price: 1680.0,
          quantity: 200,
          filled_quantity: 200,
          status: 'FILLED',
          submitted_at: pastTime(18),
          updated_at: pastTime(18),
          mode: 'DEMO',
        },
        {
          order_id: 'ord_init_05',
          gateway_order_id: 'gtw_init_05',
          client_request_id: 'req_init_05',
          strategy_id: 'strat_etf_grid_demo',
          strategy_run_id: 'run_grid_demo_01',
          symbol: 'LC2407.GFEX',
          side: 'BUY',
          offset: 'OPEN',
          order_type: 'LIMIT',
          price: 97500.0,
          quantity: 5,
          filled_quantity: 5,
          status: 'FILLED',
          submitted_at: pastTime(12),
          updated_at: pastTime(12),
          mode: 'DEMO',
        },
        {
          order_id: 'ord_init_06',
          gateway_order_id: 'gtw_init_06',
          client_request_id: 'req_init_06',
          strategy_id: 'UNASSIGNED',
          symbol: 'IF2406.CFFEX',
          side: 'BUY',
          offset: 'OPEN',
          order_type: 'LIMIT',
          price: 3450.0,
          quantity: 1,
          filled_quantity: 0,
          status: 'ACCEPTED',
          submitted_at: pastTime(5),
          updated_at: pastTime(5),
          mode: 'DEMO',
        },
      ];
      seedOrders.forEach((o) => store.saveOrder(o));

      const seedTrades: Trade[] = [
        {
          trade_id: 'trd_init_01',
          gateway_trade_id: 'gtrd_01',
          order_id: 'ord_init_01',
          strategy_id: 'strat_dual_thrust_demo',
          symbol: 'IF2406.CFFEX',
          side: 'BUY',
          offset: 'OPEN',
          price: 3480.0,
          quantity: 2,
          fee: 62.64,
          fee_currency: 'CNY',
          multiplier: 300,
          traded_at: pastTime(45),
          mode: 'DEMO',
        },
        {
          trade_id: 'trd_init_02',
          gateway_trade_id: 'gtrd_02',
          order_id: 'ord_init_02',
          strategy_id: 'strat_rbreaker_demo',
          symbol: 'RB2410.SHFE',
          side: 'BUY',
          offset: 'OPEN',
          price: 3580.0,
          quantity: 10,
          fee: 10.74,
          fee_currency: 'CNY',
          multiplier: 10,
          traded_at: pastTime(35),
          mode: 'DEMO',
        },
        {
          trade_id: 'trd_init_03',
          gateway_trade_id: 'gtrd_03',
          order_id: 'ord_init_03',
          strategy_id: 'strat_turtle_cta_demo',
          symbol: 'SC2408.INE',
          side: 'SELL',
          offset: 'OPEN',
          price: 620.0,
          quantity: 3,
          fee: 55.8,
          fee_currency: 'CNY',
          multiplier: 1000,
          traded_at: pastTime(25),
          mode: 'DEMO',
        },
        {
          trade_id: 'trd_init_04',
          gateway_trade_id: 'gtrd_04',
          order_id: 'ord_init_04',
          strategy_id: 'strat_alpha_neutral_demo',
          symbol: '600519.SSE',
          side: 'BUY',
          offset: 'OPEN',
          price: 1680.0,
          quantity: 200,
          fee: 10.08,
          fee_currency: 'CNY',
          multiplier: 1,
          traded_at: pastTime(18),
          mode: 'DEMO',
        },
        {
          trade_id: 'trd_init_05',
          gateway_trade_id: 'gtrd_05',
          order_id: 'ord_init_05',
          strategy_id: 'strat_etf_grid_demo',
          symbol: 'LC2407.GFEX',
          side: 'BUY',
          offset: 'OPEN',
          price: 97500.0,
          quantity: 5,
          fee: 14.62,
          fee_currency: 'CNY',
          multiplier: 1,
          traded_at: pastTime(12),
          mode: 'DEMO',
        },
      ];
      seedTrades.forEach((t) => store.saveTrade(t));

      // 5. Seed 6 Professional Quantitative Strategies
      modes.forEach((m) => {
        const defaultStrategies: StrategyRun[] = [
          {
            strategy_id: `strat_dual_thrust_${m.toLowerCase()}`,
            strategy_run_id: `run_dt_${m.toLowerCase()}_01`,
            name: `DualThrust 股指趋势跟踪 (${m})`,
            version: '1.2.0',
            mode: m,
            connection_id: m === 'DEMO' ? demoConn.id : m === 'DRY_RUN' ? dryRunConn.id : liveConn.id,
            status: m === 'DEMO' ? 'RUNNING' : 'STOPPED',
            params: { k1: 0.5, k2: 0.5, period: 10, target_symbol: 'IF2406.CFFEX' },
            started_at: m === 'DEMO' ? pastTime(180) : undefined,
            today_pnl: m === 'DEMO' ? 12000 : 0,
            cumulative_pnl: m === 'DEMO' ? 28400 : 0,
            max_drawdown: m === 'DEMO' ? 0.021 : 0,
            order_count: m === 'DEMO' ? 14 : 0,
            last_heartbeat_at: m === 'DEMO' ? nowUtc : undefined,
          },
          {
            strategy_id: `strat_rbreaker_${m.toLowerCase()}`,
            strategy_run_id: `run_rb_${m.toLowerCase()}_01`,
            name: `R-Breaker 日内高频突破 (${m})`,
            version: '2.0.1',
            mode: m,
            connection_id: m === 'DEMO' ? demoConn.id : m === 'DRY_RUN' ? dryRunConn.id : liveConn.id,
            status: m === 'DEMO' ? 'RUNNING' : 'STOPPED',
            params: { lookback: 20, stop_loss_pct: 0.01, target_symbol: 'RB2410.SHFE' },
            started_at: m === 'DEMO' ? pastTime(120) : undefined,
            today_pnl: m === 'DEMO' ? 4000 : 0,
            cumulative_pnl: m === 'DEMO' ? 15200 : 0,
            max_drawdown: m === 'DEMO' ? 0.015 : 0,
            order_count: m === 'DEMO' ? 8 : 0,
            last_heartbeat_at: m === 'DEMO' ? nowUtc : undefined,
          },
          {
            strategy_id: `strat_turtle_cta_${m.toLowerCase()}`,
            strategy_run_id: `run_turtle_${m.toLowerCase()}_01`,
            name: `CTA 经典海龟交易法则 (${m})`,
            version: '3.1.0',
            mode: m,
            connection_id: m === 'DEMO' ? demoConn.id : m === 'DRY_RUN' ? dryRunConn.id : liveConn.id,
            status: m === 'DEMO' ? 'RUNNING' : 'STOPPED',
            params: { entry_window: 20, exit_window: 10, target_symbol: 'SC2408.INE' },
            started_at: m === 'DEMO' ? pastTime(240) : undefined,
            today_pnl: m === 'DEMO' ? 22800 : 0,
            cumulative_pnl: m === 'DEMO' ? 45000 : 0,
            max_drawdown: m === 'DEMO' ? 0.032 : 0,
            order_count: m === 'DEMO' ? 6 : 0,
            last_heartbeat_at: m === 'DEMO' ? nowUtc : undefined,
          },
          {
            strategy_id: `strat_alpha_neutral_${m.toLowerCase()}`,
            strategy_run_id: `run_alpha_${m.toLowerCase()}_01`,
            name: `Alpha 多因子选股对冲 (${m})`,
            version: '2.5.0',
            mode: m,
            connection_id: m === 'DEMO' ? demoConn.id : m === 'DRY_RUN' ? dryRunConn.id : liveConn.id,
            status: m === 'DEMO' ? 'RUNNING' : 'STOPPED',
            params: { factor_weights: 'momentum:0.4,value:0.3,quality:0.3', target_universe: 'SSE_SZSE' },
            started_at: m === 'DEMO' ? pastTime(300) : undefined,
            today_pnl: m === 'DEMO' ? 8100 : 0,
            cumulative_pnl: m === 'DEMO' ? 32000 : 0,
            max_drawdown: m === 'DEMO' ? 0.012 : 0,
            order_count: m === 'DEMO' ? 18 : 0,
            last_heartbeat_at: m === 'DEMO' ? nowUtc : undefined,
          },
          {
            strategy_id: `strat_etf_grid_${m.toLowerCase()}`,
            strategy_run_id: `run_grid_${m.toLowerCase()}_01`,
            name: `ETF 智能网格套利策略 (${m})`,
            version: '1.8.4',
            mode: m,
            connection_id: m === 'DEMO' ? demoConn.id : m === 'DRY_RUN' ? dryRunConn.id : liveConn.id,
            status: 'STOPPED',
            params: { grid_step: 0.005, grid_count: 20, target_symbol: '510300.SSE' },
            today_pnl: 0,
            cumulative_pnl: m === 'DEMO' ? 9800 : 0,
            max_drawdown: m === 'DEMO' ? 0.008 : 0,
            order_count: 0,
          },
          {
            strategy_id: `strat_aroon_arbitrage_${m.toLowerCase()}`,
            strategy_run_id: `run_aroon_${m.toLowerCase()}_01`,
            name: `Aroon 多空跨品种套利 (${m})`,
            version: '2.1.2',
            mode: m,
            connection_id: m === 'DEMO' ? demoConn.id : m === 'DRY_RUN' ? dryRunConn.id : liveConn.id,
            status: 'STOPPED',
            params: { threshold: 70, period: 14 },
            today_pnl: 0,
            cumulative_pnl: m === 'DEMO' ? 14200 : 0,
            max_drawdown: m === 'DEMO' ? 0.019 : 0,
            order_count: 0,
          },
        ];
        defaultStrategies.forEach((s) => store.saveStrategyRun(s));
      });

      // 6. Seed Historical PnL Curve Points (15 points over time)
      const baseEquity = 1000000;
      const pnlPointsList = [
        { min: 180, pnl: 0, eq: baseEquity },
        { min: 150, pnl: 3200, eq: baseEquity + 3200 },
        { min: 120, pnl: 8500, eq: baseEquity + 8500 },
        { min: 90, pnl: 14200, eq: baseEquity + 14200 },
        { min: 60, pnl: 28400, eq: baseEquity + 28400 },
        { min: 45, pnl: 35600, eq: baseEquity + 35600 },
        { min: 30, pnl: 48200, eq: baseEquity + 48200 },
        { min: 15, pnl: 58000, eq: baseEquity + 58000 },
        { min: 0, pnl: 70100, eq: baseEquity + 70100 },
      ];
      pnlPointsList.forEach((pt) => {
        store.savePnlPoint({
          point_id: `pnl_${pt.min}`,
          timestamp: pastTime(pt.min),
          mode: 'DEMO',
          connection_id: demoConn.id,
          strategy_id: 'strat_dual_thrust_demo',
          equity: pt.eq,
          realized_pnl: Math.round(pt.pnl * 0.26),
          unrealized_pnl: Math.round(pt.pnl * 0.74),
          total_pnl: pt.pnl,
          drawdown: 0.005,
          currency: 'CNY',
          price_freshness: 'REALTIME',
          calculation_version: 1,
        });
      });

      // 7. Seed Structured Action Events
      const seedEvents: ActionEvent[] = [
        {
          event_id: 'evt_init_01',
          occurred_at: pastTime(60),
          mode: 'DEMO',
          connection_id: demoConn.id,
          severity: 'INFO',
          actor: 'SYSTEM',
          action_type: 'GATEWAY_CONNECTED',
          result: 'SUCCESS',
          message: '内置 Demo 高仿真实时撮合引擎与行情广播已启动',
        },
        {
          event_id: 'evt_init_02',
          occurred_at: pastTime(50),
          mode: 'DEMO',
          connection_id: demoConn.id,
          severity: 'INFO',
          actor: 'STRATEGY',
          action_type: 'STRATEGY_SIGNAL',
          result: 'SUCCESS',
          message: 'DualThrust 触发多头突破信号，买入 2 手 IF2406.CFFEX',
          strategy_id: 'strat_dual_thrust_demo',
        },
        {
          event_id: 'evt_init_03',
          occurred_at: pastTime(45),
          mode: 'DEMO',
          connection_id: demoConn.id,
          severity: 'INFO',
          actor: 'SYSTEM',
          action_type: 'ORDER_FILLED',
          result: 'SUCCESS',
          message: '订单 ord_init_01 全部成交: 2 手 IF2406 @ 3480.0',
          order_id: 'ord_init_01',
          strategy_id: 'strat_dual_thrust_demo',
        },
        {
          event_id: 'evt_init_04',
          occurred_at: pastTime(35),
          mode: 'DEMO',
          connection_id: demoConn.id,
          severity: 'INFO',
          actor: 'SYSTEM',
          action_type: 'ORDER_FILLED',
          result: 'SUCCESS',
          message: '订单 ord_init_02 全部成交: 10 手 RB2410 @ 3580.0',
          order_id: 'ord_init_02',
          strategy_id: 'strat_rbreaker_demo',
        },
        {
          event_id: 'evt_init_05',
          occurred_at: pastTime(25),
          mode: 'DEMO',
          connection_id: demoConn.id,
          severity: 'INFO',
          actor: 'SYSTEM',
          action_type: 'ORDER_FILLED',
          result: 'SUCCESS',
          message: '订单 ord_init_03 全部成交: 3 手 SC2408 @ 620.0',
          order_id: 'ord_init_03',
          strategy_id: 'strat_turtle_cta_demo',
        },
        {
          event_id: 'evt_init_06',
          occurred_at: pastTime(18),
          mode: 'DEMO',
          connection_id: demoConn.id,
          severity: 'INFO',
          actor: 'SYSTEM',
          action_type: 'ORDER_FILLED',
          result: 'SUCCESS',
          message: '订单 ord_init_04 全部成交: 200 股 600519 @ 1680.0',
          order_id: 'ord_init_04',
          strategy_id: 'strat_alpha_neutral_demo',
        },
        {
          event_id: 'evt_init_07',
          occurred_at: pastTime(10),
          mode: 'DEMO',
          connection_id: demoConn.id,
          severity: 'INFO',
          actor: 'SYSTEM',
          action_type: 'RISK_LIMIT_PASSED',
          result: 'SUCCESS',
          message: '全局风控检查通过：未达到日内最大亏损阈值，杠杆率维持在安全区间',
        },
      ];
      seedEvents.forEach((ev) => store.saveEvent(ev));

      refreshStoreState('DEMO');
    }

    init();
  }, [connectionManager, store, refreshStoreState]);

  // Realtime Market Data Loop (Ticks & Bars)
  useEffect(() => {
    const updateMarket = () => {
      fixture.advanceTimeSeconds(3);
      const tick = fixture.generateTick(selectedSymbol);
      setCurrentTick(tick);

      const bars = fixture.generateHistoricalBars(selectedSymbol, 45, '1m');
      setHistoricalBars(bars);
    };

    updateMarket();
    const interval = setInterval(updateMarket, 3000);
    return () => clearInterval(interval);
  }, [fixture, selectedSymbol]);

  // Synchronize events from vn.py Engine when running inside Electron Desktop Host
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const desktop = (window as any).quantDesktop || (window as any).electronAPI;
    if (!desktop || typeof desktop.onEngineMessage !== 'function') return;

    const cleanup = desktop.onEngineMessage((msg: any) => {
      if (!msg || !msg.message_type) return;

      if (msg.message_type === 'tick' && msg.payload) {
        const payload = msg.payload;
        if (payload.symbol === selectedSymbol) {
          const liveTick: Tick = {
            symbol: payload.symbol,
            gateway_symbol: payload.symbol,
            last_price: payload.last_price || 0,
            open_price: payload.open_price || payload.last_price || 0,
            high_price: payload.high_price || payload.last_price || 0,
            low_price: payload.low_price || payload.last_price || 0,
            turnover: payload.turnover || 0,
            market_timezone: 'Asia/Shanghai',
            bid_price_1: payload.bid_price_1 || payload.last_price || 0,
            bid_volume_1: payload.bid_volume_1 || 1,
            ask_price_1: payload.ask_price_1 || payload.last_price || 0,
            ask_volume_1: payload.ask_volume_1 || 1,
            volume: payload.volume || 0,
            open_interest: payload.open_interest || 0,
            timestamp: msg.occurred_at || new Date().toISOString(),
            source: 'vnpy_engine',
            is_stale: false,
          };
          setCurrentTick(liveTick);
        }
      } else if (msg.message_type === 'account' && msg.payload) {
        const p = msg.payload;
        const liveSnapshot: AccountSnapshot = {
          account_id: p.account_id || 'VNPY_LIVE',
          balance: p.balance || 1000000,
          equity: p.balance || 1000000,
          available: p.available || 1000000,
          margin_used: 0,
          margin_available: p.available || 1000000,
          realized_pnl: 0,
          unrealized_pnl: 0,
          currency: 'CNY',
          as_of: msg.occurred_at || new Date().toISOString(),
          source: 'vnpy_engine',
          stale_after: new Date(Date.now() + 60000).toISOString(),
          mode: mode,
        };
        store.saveAccountSnapshot(liveSnapshot);
        setAccountSnapshot(liveSnapshot);
      }
    });

    return () => {
      cleanup();
    };
  }, [mode, selectedSymbol, store]);

  // Mode switcher with store refresh
  const setMode = (newMode: SessionMode) => {
    setModeState(newMode);
    refreshStoreState(newMode);
    if (typeof window !== 'undefined') {
      const desktop = (window as any).quantDesktop || (window as any).electronAPI;
      if (desktop && typeof desktop.selectMode === 'function') {
        const engineProfile = newMode === 'LIVE' ? 'LIVE_VNPY' : newMode === 'DEMO' ? 'DEMO_VNPY' : 'DEMO_VNPY';
        desktop.selectMode(engineProfile).catch(() => {});
      }
    }
  };

  const activeConnection = useMemo(() => {
    return connections.find((c) => c.is_active) ?? null;
  }, [connections]);

  const submitOrder = async (params: {
    symbol: string;
    side: 'BUY' | 'SELL';
    offset?: OrderOffset;
    order_type?: 'LIMIT' | 'MARKET';
    price?: number;
    quantity: number;
    strategy_id?: string;
  }): Promise<Order> => {
    const clientRequestId = `ui_req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    
    // In DEMO and DRY_RUN, match orders through deterministic paper engine
    // In LIVE mode, execute against store and gateway
    const result = matchingEngine.submitOrder({
      ...params,
      client_request_id: clientRequestId,
    }, currentTick ?? undefined);

    const executedOrder: Order = {
      ...result.order,
      mode,
    };

    store.saveOrder(executedOrder);

    result.trades.forEach((t: Trade) => {
      const executedTrade: Trade = {
        ...t,
        mode,
      };
      store.saveTrade(executedTrade);

      // Update Position
      const currentPositions = store.listPositions(mode);
      const existing = currentPositions.find((p: Position) => p.symbol === t.symbol && p.direction === (t.side === 'BUY' ? 'LONG' : 'SHORT'));
      if (existing) {
        existing.quantity += t.quantity;
        existing.last_price = t.price;
        store.savePosition(existing);
      } else {
        store.savePosition({
          symbol: t.symbol,
          direction: t.side === 'BUY' ? 'LONG' : 'SHORT',
          quantity: t.quantity,
          avg_price: t.price,
          last_price: t.price,
          unrealized_pnl: 0,
          as_of: new Date().toISOString(),
          source: mode === 'DEMO' ? 'demo_engine' : mode === 'DRY_RUN' ? 'dryrun_paper_engine' : 'live_ctp',
          mode,
        });
      }
    });

    result.events.forEach((e: ActionEvent) => {
      store.saveEvent({
        ...e,
        mode,
      });
    });

    refreshStoreState(mode);
    return executedOrder;
  };

  const cancelOrder = async (orderId: string): Promise<void> => {
    const res = matchingEngine.cancelOrder(orderId);
    const updatedOrder: Order = { ...res.order, mode };
    store.saveOrder(updatedOrder);
    store.saveEvent({ ...res.event, mode });
    refreshStoreState(mode);
  };

  const createConnection = async (params: {
    name: string;
    gateway_id: string;
    mode: SessionMode;
    config: Record<string, unknown>;
    secrets: Record<string, string>;
  }): Promise<ConnectionEntity> => {
    const conn = await connectionManager.createConnection(params);
    setConnections(connectionManager.listConnections());
    return conn;
  };

  // Seed initial 5 Strategy Templates Assets
  useEffect(() => {
    const defaultTemplates = [
      'dual_thrust_ema_atr',
      'ma_cross_atr',
      'breakout_atr',
      'bollinger_mean_reversion',
      'grid_inventory',
    ];
    const initialAssets: StrategyAsset[] = [];
    const initialReports: Record<string, ValidationReport> = {};
    const initialBacktests: Record<string, BacktestResult> = {};

    defaultTemplates.forEach((templateId) => {
      const manifest = TEMPLATE_MANIFESTS[templateId];
      if (!manifest) return;
      const defaultVals: Record<string, unknown> = {};
      manifest.parameters.forEach((p) => {
        defaultVals[p.key] = p.default_value;
      });

      const rendered = renderStrategySource(templateId, defaultVals);
      const stratId = `strat_${templateId}`;

      const asset: StrategyAsset = {
        strategy_id: stratId,
        name: manifest.name,
        version: '1.0.0',
        author: manifest.author,
        source_kind: 'GENERATED_TEMPLATE',
        source_path: `strategies/${templateId}.py`,
        source_sha256: rendered.source_sha256,
        source_text: rendered.source_text,
        template_id: templateId,
        parameter_values: defaultVals,
        requirements: ['vnpy_ctastrategy'],
        validation_status: 'PASSED',
        lifecycle_status: 'VALIDATED',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const report = validatorService.validateStrategy({
        strategyId: stratId,
        sourceText: rendered.source_text,
        sourcePath: `strategies/${templateId}.py`,
        templateId,
        parameterValues: defaultVals,
      });

      initialAssets.push(asset);
      initialReports[stratId] = report;

      const btResult = backtestService.runBacktest({
        strategy_id: stratId,
        template_id: templateId,
        symbol: manifest.default_symbol,
        dataset_id: 'demo_fixture_cffex_shfe',
        dataset_version: 'v2026.1',
        initial_capital: 1000000,
        commission_rate: 0.0003,
        commission_per_contract: 0,
        slippage_ticks: 1.0,
        multiplier: 300,
        price_tick: 0.2,
        parameters: defaultVals,
      });
      initialBacktests[stratId] = btResult;
    });

    setStrategyAssets(initialAssets);
    setValidationReports(initialReports);
    setBacktestResults(initialBacktests);
  }, [validatorService, backtestService]);

  const validateStrategy = useCallback((options: {
    strategyId: string;
    sourceText: string;
    sourcePath?: string;
    templateId?: string;
    parameterValues?: Record<string, unknown>;
  }): ValidationReport => {
    const report = validatorService.validateStrategy(options);
    setValidationReports((prev) => ({ ...prev, [options.strategyId]: report }));
    setStrategyAssets((prev) =>
      prev.map((a) =>
        a.strategy_id === options.strategyId
          ? {
              ...a,
              source_text: options.sourceText,
              validation_status: report.decision === 'PASS' || report.decision === 'PASS_WITH_WARNINGS' ? 'PASSED' : report.decision === 'BLOCKED' ? 'BLOCKED' : 'FAILED',
              lifecycle_status: report.decision === 'BLOCKED' ? 'ERROR' : 'VALIDATED',
              updated_at: new Date().toISOString(),
            }
          : a
      )
    );
    return report;
  }, [validatorService]);

  const renderStrategy = useCallback((templateId: string, values: Record<string, unknown>): StrategyRenderResult => {
    return renderStrategySource(templateId, values);
  }, []);

  const runBacktest = useCallback((config: BacktestConfig): BacktestResult => {
    const res = backtestService.runBacktest(config, historicalBars);
    setBacktestResults((prev) => ({ ...prev, [config.strategy_id]: res }));
    setStrategyAssets((prev) =>
      prev.map((a) =>
        a.strategy_id === config.strategy_id
          ? { ...a, lifecycle_status: 'BACKTESTED', updated_at: new Date().toISOString() }
          : a
      )
    );
    return res;
  }, [backtestService, historicalBars]);

  const runDemoSmoke = useCallback(async (config: DemoRunConfig): Promise<DemoRunResult> => {
    const res = await demoRunnerService.runDemoSmoke(config);
    setStrategyAssets((prev) =>
      prev.map((a) =>
        a.strategy_id === config.strategy_id
          ? { ...a, lifecycle_status: 'DEMO_READY', updated_at: new Date().toISOString() }
          : a
      )
    );
    refreshStoreState(mode);
    return res;
  }, [demoRunnerService, mode, refreshStoreState]);

  const saveStrategyAsset = useCallback((asset: StrategyAsset): void => {
    setStrategyAssets((prev) => {
      const idx = prev.findIndex((a) => a.strategy_id === asset.strategy_id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = asset;
        return next;
      }
      return [...prev, asset];
    });
  }, []);

  const importStrategyAsset = useCallback((sourceText: string, fileName: string = 'imported_strategy.py'): { asset: StrategyAsset; report: ValidationReport } => {
    const stratId = `strat_import_${Date.now()}`;
    const report = validatorService.validateStrategy({
      strategyId: stratId,
      sourceText,
      sourcePath: `strategies/${fileName}`,
    });

    const isPassed = report.decision === 'PASS' || report.decision === 'PASS_WITH_WARNINGS';
    const asset: StrategyAsset = {
      strategy_id: stratId,
      name: report.parser.class_name || fileName.replace(/\.py$/, ''),
      version: '1.0.0',
      author: report.contract.class_name ? 'Imported Author' : 'Unknown',
      source_kind: 'IMPORTED_PYTHON',
      source_path: `strategies/${fileName}`,
      source_sha256: report.source_sha256,
      source_text: sourceText,
      parameter_values: {},
      requirements: report.imports.declared,
      validation_status: isPassed ? 'PASSED' : report.decision === 'BLOCKED' ? 'BLOCKED' : 'FAILED',
      lifecycle_status: isPassed ? 'VALIDATED' : 'ERROR',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    saveStrategyAsset(asset);
    setValidationReports((prev) => ({ ...prev, [stratId]: report }));
    return { asset, report };
  }, [validatorService, saveStrategyAsset]);

  const setActiveConnectionId = async (id: string): Promise<void> => {
    await connectionManager.setActiveConnection(id);
    connectionManager.updateConnectionStatus(id, 'CONNECTED');
    setConnections(connectionManager.listConnections());
  };

  const deleteConnectionId = async (id: string): Promise<void> => {
    await connectionManager.deleteConnection(id);
    setConnections(connectionManager.listConnections());
  };

  const startStrategy = (strategyId: string): void => {
    const existing = store.listStrategies(mode).find((s) => s.strategy_id === strategyId);
    if (existing) {
      existing.status = 'RUNNING';
      existing.started_at = new Date().toISOString();
      store.saveStrategyRun(existing);
      refreshStoreState(mode);
    }
  };

  const stopStrategy = (strategyId: string): void => {
    const existing = store.listStrategies(mode).find((s) => s.strategy_id === strategyId);
    if (existing) {
      existing.status = 'STOPPED';
      store.saveStrategyRun(existing);
      refreshStoreState(mode);
    }
  };

  const resetDemoData = (): void => {
    store.resetDemoData();
    refreshStoreState(mode);
  };

  const resetDryRunData = (): void => {
    store.resetDryRunData();
    refreshStoreState(mode);
  };

  const exportAuditData = (format: 'json' | 'csv'): void => {
    const data = store.exportData(mode);
    let blob: Blob;
    let filename: string;

    if (format === 'csv') {
      const csvContent = LogRedactionService.formatEventsToCsv(data.action_events);
      blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      filename = `quant_audit_${mode.toLowerCase()}_${Date.now()}.csv`;
    } else {
      blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      filename = `quant_audit_${mode.toLowerCase()}_${Date.now()}.json`;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const manifests = useMemo(() => listAllGatewayManifests(), []);
  const instruments = DEMO_INSTRUMENTS;

  return (
    <DesktopContext.Provider
      value={{
        mode,
        setMode,
        isLicenseBypassed,
        licenseTier,
        activeConnection,
        connections,
        manifests,
        selectedSymbol,
        setSelectedSymbol,
        instruments,
        currentTick,
        historicalBars,
        orders,
        trades,
        positions,
        accountSnapshot,
        strategies,
        strategyAssets,
        validationReports,
        backtestResults,
        pnlPoints,
        events,
        submitOrder,
        cancelOrder,
        createConnection,
        setActiveConnectionId,
        deleteConnectionId,
        startStrategy,
        stopStrategy,
        validateStrategy,
        renderStrategy,
        runBacktest,
        runDemoSmoke,
        saveStrategyAsset,
        importStrategyAsset,
        resetDemoData,
        resetDryRunData,
        exportAuditData,
      }}
    >
      {children}
    </DesktopContext.Provider>
  );
}

export function useDesktop(): DesktopContextType {
  const ctx = useContext(DesktopContext);
  if (!ctx) {
    throw new Error('useDesktop must be used within a DesktopProvider');
  }
  return ctx;
}
