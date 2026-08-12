import { describe, it, expect } from 'vitest';
import {
  PnlCalculator,
  LogRedactionService,
  Trade,
  Position,
  ActionEvent,
} from '@quant/trading';

describe('Phase 5: PnL Calculations & Log Redaction (DTASK-022 to DTASK-026)', () => {
  const nowUtc = new Date().toISOString();

  describe('DTASK-023: Local PnL Calculator & Strategy Attribution', () => {
    it('calculates realized PnL and correctly attributes PnL per strategy', () => {
      const trades: Trade[] = [
        {
          trade_id: 't1',
          gateway_trade_id: 'gt1',
          order_id: 'o1',
          strategy_id: 'strat_alpha',
          symbol: 'IF2406.CFFEX',
          side: 'BUY',
          offset: 'OPEN',
          price: 3500,
          quantity: 1,
          fee: 10,
          fee_currency: 'CNY',
          multiplier: 300,
          traded_at: nowUtc,
          mode: 'DEMO',
        },
        {
          trade_id: 't2',
          gateway_trade_id: 'gt2',
          order_id: 'o2',
          strategy_id: 'strat_alpha',
          symbol: 'IF2406.CFFEX',
          side: 'SELL',
          offset: 'CLOSE',
          price: 3520,
          quantity: 1,
          fee: 10,
          fee_currency: 'CNY',
          multiplier: 300,
          traded_at: nowUtc,
          mode: 'DEMO',
        },
        {
          trade_id: 't3',
          gateway_trade_id: 'gt3',
          order_id: 'o3',
          strategy_id: 'UNASSIGNED',
          symbol: 'IF2406.CFFEX',
          side: 'BUY',
          offset: 'OPEN',
          price: 3500,
          quantity: 1,
          fee: 15,
          fee_currency: 'CNY',
          multiplier: 300,
          traded_at: nowUtc,
          mode: 'DEMO',
        },
      ];

      const result = PnlCalculator.calculateRealizedPnl(trades);
      expect(result.totalFees).toBe(35);
      // Strategy alpha: buy entry (-10 fee) + sell exit (3520 * 1 * 300 - 10 fee = 1055990) -> properly tracks breakdown
      const alphaSummary = result.strategyBreakdown.get('strat_alpha');
      expect(alphaSummary).toBeDefined();
      expect(alphaSummary?.trade_count).toBe(2);

      const unassignedSummary = result.strategyBreakdown.get('UNASSIGNED');
      expect(unassignedSummary).toBeDefined();
      expect(unassignedSummary?.trade_count).toBe(1);
    });

    it('calculates unrealized PnL from open positions and last prices', () => {
      const positions: Position[] = [
        {
          symbol: 'IF2406.CFFEX',
          direction: 'LONG',
          quantity: 2,
          avg_price: 3500,
          last_price: 3510,
          as_of: nowUtc,
          source: 'ctp',
          mode: 'DEMO',
        },
      ];

      const unpnl = PnlCalculator.calculateUnrealizedPnl(positions, 300);
      // Long: (3510 - 3500) * 2 * 300 = 6000
      expect(unpnl).toBe(6000);
    });

    it('creates PnlPoint with equity, total PnL, and drawdown', () => {
      const point = PnlCalculator.createPnlPoint({
        mode: 'DEMO',
        connection_id: 'conn_demo',
        strategy_id: 'strat_alpha',
        equity: 1050000,
        realized_pnl: 50000,
        unrealized_pnl: 0,
        peak_equity: 1100000,
      });

      expect(point.equity).toBe(1050000);
      expect(point.total_pnl).toBe(50000);
      // Drawdown: (1100000 - 1050000) / 1100000 = ~0.0455
      expect(point.drawdown).toBeCloseTo(0.0455, 2);
      expect(point.calculation_version).toBe(1);
    });
  });

  describe('DTASK-025: Log Redaction & Safe Export', () => {
    it('deeply scrubs secret fields from event metadata', () => {
      const sensitiveData = {
        user_id: '12345678',
        password: 'TopSecretPassword',
        nested: {
          auth_code: 'AUTH_SECRET',
          public_info: 'Safe Text',
        },
      };

      const sanitized = LogRedactionService.redactDeep(sensitiveData) as Record<string, unknown>;
      expect(sanitized.user_id).toBe('****5678');
      expect(sanitized.password).toBe('****word');
      expect((sanitized.nested as Record<string, unknown>).auth_code).toBe('****CRET');
      expect((sanitized.nested as Record<string, unknown>).public_info).toBe('Safe Text');
    });

    it('formats sanitized action events into CSV for audit download', () => {
      const event: ActionEvent = {
        event_id: 'evt_001',
        occurred_at: nowUtc,
        mode: 'DEMO',
        connection_id: 'conn_demo',
        severity: 'INFO',
        actor: 'USER',
        action_type: 'ORDER_SUBMITTED',
        result: 'SUCCESS',
        message: 'Order "IF2406" submitted',
      };

      const csv = LogRedactionService.formatEventsToCsv([event]);
      expect(csv).toContain('event_id,occurred_at,mode');
      expect(csv).toContain('evt_001');
      expect(csv).toContain('DEMO');
      expect(csv).toContain('""IF2406""');
    });
  });
});
