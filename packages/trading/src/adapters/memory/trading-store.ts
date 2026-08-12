import {
  SessionMode,
  Order,
  Trade,
  Position,
  AccountSnapshot,
  StrategyRun,
  PnlPoint,
  ActionEvent,
} from '../../domain/contracts';

export interface PartitionedState {
  orders: Map<string, Order>;
  trades: Trade[];
  positions: Map<string, Position>;
  accountSnapshots: AccountSnapshot[];
  strategies: Map<string, StrategyRun>;
  pnlPoints: PnlPoint[];
  events: ActionEvent[];
}

export class InMemoryTradingStore {
  private demoState: PartitionedState;
  private dryRunState: PartitionedState;
  private liveState: PartitionedState;

  constructor() {
    this.demoState = this.createEmptyState();
    this.dryRunState = this.createEmptyState();
    this.liveState = this.createEmptyState();
  }

  private createEmptyState(): PartitionedState {
    return {
      orders: new Map(),
      trades: [],
      positions: new Map(),
      accountSnapshots: [],
      strategies: new Map(),
      pnlPoints: [],
      events: [],
    };
  }

  private getState(mode: SessionMode): PartitionedState {
    if (mode === 'DEMO') return this.demoState;
    if (mode === 'DRY_RUN') return this.dryRunState;
    return this.liveState;
  }

  public saveOrder(order: Order): void {
    this.getState(order.mode).orders.set(order.order_id, order);
  }

  public getOrder(mode: SessionMode, orderId: string): Order | undefined {
    return this.getState(mode).orders.get(orderId);
  }

  public listOrders(mode: SessionMode, filter?: { strategy_id?: string; symbol?: string }): Order[] {
    const list = Array.from(this.getState(mode).orders.values());
    return list.filter((o) => {
      if (filter?.strategy_id && o.strategy_id !== filter.strategy_id) return false;
      if (filter?.symbol && o.symbol !== filter.symbol) return false;
      return true;
    });
  }

  public saveTrade(trade: Trade): void {
    this.getState(trade.mode).trades.push(trade);
  }

  public listTrades(mode: SessionMode, filter?: { strategy_id?: string; symbol?: string }): Trade[] {
    return this.getState(mode).trades.filter((t) => {
      if (filter?.strategy_id && t.strategy_id !== filter.strategy_id) return false;
      if (filter?.symbol && t.symbol !== filter.symbol) return false;
      return true;
    });
  }

  public savePosition(pos: Position): void {
    const key = `${pos.symbol}_${pos.direction}`;
    this.getState(pos.mode).positions.set(key, pos);
  }

  public listPositions(mode: SessionMode): Position[] {
    return Array.from(this.getState(mode).positions.values());
  }

  public saveAccountSnapshot(snapshot: AccountSnapshot): void {
    this.getState(snapshot.mode).accountSnapshots.push(snapshot);
  }

  public getLatestAccountSnapshot(mode: SessionMode): AccountSnapshot | undefined {
    const snapshots = this.getState(mode).accountSnapshots;
    return snapshots.length > 0 ? snapshots[snapshots.length - 1] : undefined;
  }

  public saveStrategyRun(strat: StrategyRun): void {
    this.getState(strat.mode).strategies.set(strat.strategy_id, strat);
  }

  public listStrategies(mode: SessionMode): StrategyRun[] {
    return Array.from(this.getState(mode).strategies.values());
  }

  public savePnlPoint(point: PnlPoint): void {
    this.getState(point.mode).pnlPoints.push(point);
  }

  public listPnlPoints(mode: SessionMode, filter?: { strategy_id?: string }): PnlPoint[] {
    return this.getState(mode).pnlPoints.filter((p) => {
      if (filter?.strategy_id && p.strategy_id !== filter.strategy_id) return false;
      return true;
    });
  }

  public saveEvent(event: ActionEvent): void {
    this.getState(event.mode).events.push(event);
  }

  public listEvents(mode: SessionMode, filter?: { action_type?: string; severity?: string }): ActionEvent[] {
    return this.getState(mode).events.filter((e) => {
      if (filter?.action_type && e.action_type !== filter.action_type) return false;
      if (filter?.severity && e.severity !== filter.severity) return false;
      return true;
    });
  }

  /**
   * Clears only the DEMO partition without touching DRY_RUN or LIVE partitions.
   */
  public resetDemoData(): { clearedOrders: number; clearedTrades: number; clearedEvents: number } {
    const clearedOrders = this.demoState.orders.size;
    const clearedTrades = this.demoState.trades.length;
    const clearedEvents = this.demoState.events.length;

    this.demoState = this.createEmptyState();

    return {
      clearedOrders,
      clearedTrades,
      clearedEvents,
    };
  }

  /**
   * Clears only the DRY_RUN partition without touching DEMO or LIVE partitions.
   */
  public resetDryRunData(): { clearedOrders: number; clearedTrades: number; clearedEvents: number } {
    const clearedOrders = this.dryRunState.orders.size;
    const clearedTrades = this.dryRunState.trades.length;
    const clearedEvents = this.dryRunState.events.length;

    this.dryRunState = this.createEmptyState();

    return {
      clearedOrders,
      clearedTrades,
      clearedEvents,
    };
  }

  /**
   * Exports sanitized data for audit / backup.
   */
  public exportData(mode: SessionMode): {
    mode: SessionMode;
    exported_at: string;
    orders: Order[];
    trades: Trade[];
    positions: Position[];
    account_snapshots: AccountSnapshot[];
    strategies: StrategyRun[];
    pnl_points: PnlPoint[];
    action_events: ActionEvent[];
  } {
    const state = this.getState(mode);
    return {
      mode,
      exported_at: new Date().toISOString(),
      orders: Array.from(state.orders.values()),
      trades: [...state.trades],
      positions: Array.from(state.positions.values()),
      account_snapshots: [...state.accountSnapshots],
      strategies: Array.from(state.strategies.values()),
      pnl_points: [...state.pnlPoints],
      action_events: [...state.events],
    };
  }
}
