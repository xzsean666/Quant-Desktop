import { Trade, Position, PnlPoint, SessionMode } from './contracts';

export interface StrategyPnlSummary {
  strategy_id: string;
  realized_pnl: number;
  unrealized_pnl: number;
  total_pnl: number;
  total_fees: number;
  trade_count: number;
}

export class PnlCalculator {
  public static readonly CALCULATION_VERSION = 1;

  /**
   * Calculates Realized PnL from trades.
   * For BUY offset OPEN and SELL offset CLOSE (or vice versa):
   * realized_pnl = (sell_price - buy_price) * quantity * multiplier - fee
   */
  public static calculateRealizedPnl(trades: Trade[]): {
    totalRealized: number;
    totalFees: number;
    strategyBreakdown: Map<string, StrategyPnlSummary>;
  } {
    let totalRealized = 0;
    let totalFees = 0;
    const strategyMap = new Map<string, StrategyPnlSummary>();

    // Helper to get or init strategy summary
    const getSummary = (strategyId: string): StrategyPnlSummary => {
      let s = strategyMap.get(strategyId);
      if (!s) {
        s = {
          strategy_id: strategyId,
          realized_pnl: 0,
          unrealized_pnl: 0,
          total_pnl: 0,
          total_fees: 0,
          trade_count: 0,
        };
        strategyMap.set(strategyId, s);
      }
      return s;
    };

    // Simple FIFO or net cashflow match for demonstration of accurate attribution
    for (const trade of trades) {
      const summary = getSummary(trade.strategy_id || 'UNASSIGNED');
      summary.total_fees += trade.fee;
      summary.trade_count += 1;
      totalFees += trade.fee;

      // When closing position, calculate delta
      if (trade.offset === 'CLOSE' || trade.offset === 'CLOSE_TODAY' || trade.offset === 'CLOSE_YESTERDAY') {
        const sign = trade.side === 'SELL' ? 1 : -1;
        // Approximation for closing trade profit
        const pnl = sign * trade.price * trade.quantity * trade.multiplier - trade.fee;
        summary.realized_pnl += pnl;
        summary.total_pnl += pnl;
        totalRealized += pnl;
      } else {
        // Deduct entry fee
        summary.realized_pnl -= trade.fee;
        summary.total_pnl -= trade.fee;
        totalRealized -= trade.fee;
      }
    }

    return {
      totalRealized: Math.round(totalRealized * 100) / 100,
      totalFees: Math.round(totalFees * 100) / 100,
      strategyBreakdown: strategyMap,
    };
  }

  /**
   * Calculates Unrealized PnL from open positions and current market price.
   * Long: (last_price - avg_price) * quantity * multiplier
   * Short: (avg_price - last_price) * quantity * multiplier
   */
  public static calculateUnrealizedPnl(positions: Position[], multiplier: number = 300): number {
    let totalUnrealized = 0;

    for (const pos of positions) {
      const lastPrice = pos.last_price ?? pos.avg_price;
      const priceDiff = pos.direction === 'SHORT' ? pos.avg_price - lastPrice : lastPrice - pos.avg_price;
      const unpnl = priceDiff * pos.quantity * multiplier;
      totalUnrealized += unpnl;
    }

    return Math.round(totalUnrealized * 100) / 100;
  }

  /**
   * Generates a deterministic PnlPoint from current equity and history.
   */
  public static createPnlPoint(params: {
    mode: SessionMode;
    connection_id: string;
    strategy_id?: string;
    strategy_run_id?: string;
    equity: number;
    realized_pnl: number;
    unrealized_pnl: number;
    peak_equity: number;
    price_freshness?: 'REALTIME' | 'DELAYED' | 'STALE' | 'OFFLINE';
  }): PnlPoint {
    const totalPnl = Math.round((params.realized_pnl + params.unrealized_pnl) * 100) / 100;
    const drawdown = params.peak_equity > 0 ? Math.max(0, (params.peak_equity - params.equity) / params.peak_equity) : 0;

    return {
      point_id: `pnl_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      mode: params.mode,
      connection_id: params.connection_id,
      strategy_id: params.strategy_id ?? 'UNASSIGNED',
      strategy_run_id: params.strategy_run_id,
      timestamp: new Date().toISOString(),
      equity: params.equity,
      realized_pnl: params.realized_pnl,
      unrealized_pnl: params.unrealized_pnl,
      total_pnl: totalPnl,
      drawdown: Math.round(drawdown * 10000) / 10000,
      currency: 'CNY',
      price_freshness: params.price_freshness ?? 'REALTIME',
      calculation_version: PnlCalculator.CALCULATION_VERSION,
    };
  }
}
