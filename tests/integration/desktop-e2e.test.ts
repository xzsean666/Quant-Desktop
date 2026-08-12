import { describe, it, expect } from 'vitest';
import {
  SessionModeManager,
  DemoMarketFixture,
  DemoMatchingEngine,
  InMemoryTradingStore,
  InMemorySecretVault,
  ConnectionManager,
  TestConnectionUseCase,
  PnlCalculator,
  LogRedactionService,
  ActionConfirmationGuard,
  CtpGatewayAdapter,
  TradingService,
  getGatewayManifest,
} from '@quant/trading';

describe('DTASK-027: End-to-End Desktop MVP Trading Lifecycle Regression', () => {
  it('executes full Demo trading lifecycle, PnL attribution, secret protection, audit export, and reset', async () => {
    // 1. Setup Environment
    const modeManager = new SessionModeManager();
    expect(modeManager.getMode()).toBe('DEMO');

    const vault = new InMemorySecretVault();
    const connManager = new ConnectionManager(vault);
    const store = new InMemoryTradingStore();
    const fixture = new DemoMarketFixture({ seed: 100 });
    const matchingEngine = new DemoMatchingEngine(fixture);

    // 2. Create Demo & Live Connections
    const demoManifest = getGatewayManifest('demo')!;
    const demoConn = await connManager.createConnection({
      name: '内置 Demo 环境',
      gateway_id: 'demo',
      mode: 'DEMO',
      config: { account_name: 'Tester' },
    });
    await connManager.setActiveConnection(demoConn.id);
    connManager.updateConnectionStatus(demoConn.id, 'CONNECTED');
    expect(connManager.getActiveConnection()?.id).toBe(demoConn.id);

    // 3. 4-Channel Capability Probe
    const probeUseCase = new TestConnectionUseCase();
    const probe = await probeUseCase.execute({
      manifest: demoManifest,
      config: { account_name: 'Tester' },
    });
    expect(probe.overall_status).toBe('CONNECTED');
    expect(probe.channels.transport.state).toBe('HEALTHY');
    expect(probe.channels.market_data.state).toBe('HEALTHY');
    expect(probe.channels.trading.state).toBe('HEALTHY');
    expect(probe.channels.account.state).toBe('HEALTHY');

    // 4. Submit Orders in Demo
    const buyResult = matchingEngine.submitOrder({
      symbol: 'IF2406.CFFEX',
      side: 'BUY',
      offset: 'OPEN',
      order_type: 'MARKET',
      quantity: 2,
      strategy_id: 'strat_dual_thrust',
      strategy_run_id: 'run_01',
      client_request_id: 'e2e_req_01',
    });

    expect(buyResult.order.status).toBe('FILLED');
    expect(buyResult.trades).toHaveLength(1);
    store.saveOrder(buyResult.order);
    buyResult.trades.forEach((t) => store.saveTrade(t));
    buyResult.events.forEach((e) => store.saveEvent(e));

    // Update position
    store.savePosition({
      symbol: 'IF2406.CFFEX',
      direction: 'LONG',
      quantity: 2,
      avg_price: buyResult.trades[0].price,
      last_price: buyResult.trades[0].price + 10,
      unrealized_pnl: 6000,
      as_of: new Date().toISOString(),
      source: 'demo_engine',
      mode: 'DEMO',
    });

    // Close partial position
    const sellResult = matchingEngine.submitOrder({
      symbol: 'IF2406.CFFEX',
      side: 'SELL',
      offset: 'CLOSE',
      order_type: 'MARKET',
      quantity: 1,
      strategy_id: 'strat_dual_thrust',
      strategy_run_id: 'run_01',
      client_request_id: 'e2e_req_02',
    });

    expect(sellResult.order.status).toBe('FILLED');
    store.saveOrder(sellResult.order);
    sellResult.trades.forEach((t) => store.saveTrade(t));
    sellResult.events.forEach((e) => store.saveEvent(e));

    // 5. PnL Calculation & Attribution
    const allTrades = store.listTrades('DEMO');
    expect(allTrades).toHaveLength(2);

    const pnlReport = PnlCalculator.calculateRealizedPnl(allTrades);
    expect(pnlReport.totalFees).toBeGreaterThan(0);
    const strategyAttribution = pnlReport.strategyBreakdown.get('strat_dual_thrust');
    expect(strategyAttribution).toBeDefined();
    expect(strategyAttribution?.trade_count).toBe(2);

    const unpnl = PnlCalculator.calculateUnrealizedPnl(store.listPositions('DEMO'), 300);
    expect(unpnl).toBeGreaterThanOrEqual(0);

    // 6. Action Log Redaction & Safe Audit Export
    const events = store.listEvents('DEMO');
    expect(events.length).toBeGreaterThanOrEqual(2);

    const csvExport = LogRedactionService.formatEventsToCsv(events);
    expect(csvExport).toContain('ORDER_SUBMITTED');
    expect(csvExport).not.toContain('password');

    const jsonExport = store.exportData('DEMO');
    expect(jsonExport.mode).toBe('DEMO');
    expect(jsonExport.orders).toHaveLength(2);

    // 7. Demo Data Reset
    const resetStats = store.resetDemoData();
    expect(resetStats.clearedOrders).toBe(2);
    expect(store.listOrders('DEMO')).toHaveLength(0);
    expect(store.listTrades('DEMO')).toHaveLength(0);

    // 8. Live Mode Transition with Confirmation Guard
    expect(
      ActionConfirmationGuard.verifyConfirmation({
        actionType: 'ENABLE_LIVE_CONNECTION',
        targetId: 'conn_ctp',
        expectedConfirmationText: 'CONFIRM_LIVE',
        providedConfirmationText: 'CONFIRM_LIVE',
      }),
    ).toBe(true);

    modeManager.switchMode('LIVE', {
      connectionState: 'DISCONNECTED',
      activeStrategies: [],
    });
    expect(modeManager.getMode()).toBe('LIVE');

    // 9. CTP Live Gateway Adapter & Trading Service
    const ctpManifest = getGatewayManifest('ctp')!;
    const ctpConn = await connManager.createConnection({
      name: 'SimNow Live CTP',
      gateway_id: 'ctp',
      mode: 'LIVE',
      config: { user_id: '999888', broker_id: '9999' },
      secrets: { password: 'SuperSecretCTPPassword' },
    });
    await connManager.setActiveConnection(ctpConn.id);
    expect(connManager.getActiveConnection()?.id).toBe(ctpConn.id);
    expect(connManager.getConnection(demoConn.id)?.is_active).toBe(false);

    const ctpAdapter = new CtpGatewayAdapter('LIVE');
    await ctpAdapter.connect(
      { user_id: '999888', broker_id: '9999' },
      { password: 'SuperSecretCTPPassword' },
    );

    const liveService = new TradingService(store, 'LIVE');
    liveService.setGateway(ctpAdapter);

    const liveOrder = await liveService.submitOrder({
      symbol: 'IF2406.CFFEX',
      side: 'BUY',
      offset: 'OPEN',
      order_type: 'LIMIT',
      price: 3500,
      quantity: 1,
      strategy_id: 'strat_live_trend',
      client_request_id: 'live_req_01',
    });

    expect(liveOrder.mode).toBe('LIVE');
    expect(liveOrder.status).toBe('FILLED');
    expect(store.listOrders('LIVE')).toHaveLength(1);

    await liveService.syncAccountAndPositions();
    const liveAccount = store.getLatestAccountSnapshot('LIVE');
    expect(liveAccount?.mode).toBe('LIVE');
    expect(liveAccount?.account_id).toBe('****9888'); // Redacted
    expect(store.listPositions('LIVE')).toHaveLength(1);
  });
});
