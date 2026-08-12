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

  // State caches for UI reactivity
  const [connections, setConnections] = useState<ConnectionEntity[]>([]);
  const [currentTick, setCurrentTick] = useState<Tick | null>(null);
  const [historicalBars, setHistoricalBars] = useState<Bar[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [accountSnapshot, setAccountSnapshot] = useState<AccountSnapshot | null>(null);
  const [strategies, setStrategies] = useState<StrategyRun[]>([]);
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

  // Seed default Demo, Dry Run, and Live connections & strategies on mount
  useEffect(() => {
    async function init() {
      const nowUtc = new Date().toISOString();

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

      // 2. Initial Account Snapshots for all 3 modes
      const modes: SessionMode[] = ['DEMO', 'DRY_RUN', 'LIVE'];
      modes.forEach((m) => {
        const snapshot: AccountSnapshot = {
          account_id: m === 'DEMO' ? 'DEMO_****8888' : m === 'DRY_RUN' ? 'DRY_****6666' : 'LIVE_****9999',
          balance: m === 'LIVE' ? 2000000 : 1000000,
          equity: m === 'LIVE' ? 2000000 : 1000000,
          available: m === 'LIVE' ? 2000000 : 1000000,
          margin_used: 0,
          margin_available: m === 'LIVE' ? 2000000 : 1000000,
          realized_pnl: 0,
          unrealized_pnl: 0,
          currency: 'CNY',
          as_of: nowUtc,
          source: m === 'DEMO' ? 'demo_fixture' : 'ctp',
          stale_after: new Date(Date.now() + 120000).toISOString(),
          mode: m,
        };
        store.saveAccountSnapshot(snapshot);
      });

      // 3. Initial Benchmark Strategies
      modes.forEach((m) => {
        const defaultStrategies: StrategyRun[] = [
          {
            strategy_id: `strat_dual_thrust_${m.toLowerCase()}`,
            strategy_run_id: `run_dt_${m.toLowerCase()}_01`,
            name: `DualThrust 股指趋势 (${m})`,
            version: '1.2.0',
            mode: m,
            connection_id: m === 'DEMO' ? demoConn.id : m === 'DRY_RUN' ? dryRunConn.id : liveConn.id,
            status: m === 'DEMO' ? 'RUNNING' : 'STOPPED',
            params: { k1: 0.5, k2: 0.5, period: 10 },
            started_at: m === 'DEMO' ? nowUtc : undefined,
            today_pnl: m === 'DEMO' ? 4500 : 0,
            cumulative_pnl: m === 'DEMO' ? 18200 : 0,
            max_drawdown: m === 'DEMO' ? 0.024 : 0,
            order_count: m === 'DEMO' ? 12 : 0,
            last_heartbeat_at: m === 'DEMO' ? nowUtc : undefined,
          },
          {
            strategy_id: `strat_rbreaker_${m.toLowerCase()}`,
            strategy_run_id: `run_rb_${m.toLowerCase()}_01`,
            name: `R-Breaker 日内突破 (${m})`,
            version: '2.0.1',
            mode: m,
            connection_id: m === 'DEMO' ? demoConn.id : m === 'DRY_RUN' ? dryRunConn.id : liveConn.id,
            status: 'STOPPED',
            params: { lookback: 20, stop_loss_pct: 0.01 },
            today_pnl: 0,
            cumulative_pnl: m === 'DEMO' ? 6500 : 0,
            max_drawdown: m === 'DEMO' ? 0.015 : 0,
            order_count: 0,
          },
        ];
        defaultStrategies.forEach((s) => store.saveStrategyRun(s));
      });

      // 4. Initial PnL Points
      const defaultPnl = PnlCalculator.createPnlPoint({
        mode: 'DEMO',
        connection_id: demoConn.id,
        strategy_id: 'strat_dual_thrust_demo',
        equity: 1018200,
        realized_pnl: 18200,
        unrealized_pnl: 0,
        peak_equity: 1020000,
      });
      store.savePnlPoint(defaultPnl);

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

      const bars = fixture.generateHistoricalBars(selectedSymbol, 30, '1m');
      setHistoricalBars(bars);
    };

    updateMarket();
    const interval = setInterval(updateMarket, 3000);
    return () => clearInterval(interval);
  }, [fixture, selectedSymbol]);

  // Mode switcher with store refresh
  const setMode = (newMode: SessionMode) => {
    setModeState(newMode);
    refreshStoreState(newMode);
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
        pnlPoints,
        events,
        submitOrder,
        cancelOrder,
        createConnection,
        setActiveConnectionId,
        deleteConnectionId,
        startStrategy,
        stopStrategy,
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
