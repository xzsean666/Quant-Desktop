import { describe, it, expect, beforeEach } from 'vitest';
import {
  SessionModeManager,
  DemoMarketFixture,
  DemoMatchingEngine,
  InMemoryTradingStore,
  Order,
  Trade,
} from '@quant/trading';

describe('Phase 1: Demo Mode & Isolation (DTASK-004 to DTASK-007)', () => {
  describe('DTASK-004: Demo Session State Machine', () => {
    it('allows initial DEMO mode and allows switching to LIVE when disconnected and idle', () => {
      const manager = new SessionModeManager();
      expect(manager.getMode()).toBe('DEMO');

      const check = manager.canSwitchTo('LIVE', {
        connectionState: 'DISCONNECTED',
        activeStrategies: [],
      });
      expect(check.allowed).toBe(true);

      manager.switchMode('LIVE', {
        connectionState: 'DISCONNECTED',
        activeStrategies: [],
      });
      expect(manager.getMode()).toBe('LIVE');
    });

    it('blocks switching mode if connection is CONNECTED or in transition', () => {
      const manager = new SessionModeManager();
      expect(() =>
        manager.switchMode('LIVE', {
          connectionState: 'CONNECTED',
          activeStrategies: [],
        }),
      ).toThrowError(/Cannot switch mode while connection is in 'CONNECTED' state/);

      expect(() =>
        manager.switchMode('LIVE', {
          connectionState: 'TESTING',
          activeStrategies: [],
        }),
      ).toThrowError(/Cannot switch mode while connection is in 'TESTING' state/);
    });

    it('blocks switching mode if any strategy is RUNNING', () => {
      const manager = new SessionModeManager();
      expect(() =>
        manager.switchMode('LIVE', {
          connectionState: 'DISCONNECTED',
          activeStrategies: [{ strategy_id: 'strat_1', status: 'RUNNING' }],
        }),
      ).toThrowError(/Cannot switch mode while 1 strategy\(ies\) are active/);
    });
  });

  describe('DTASK-005: Deterministic Demo Market Data Fixture', () => {
    it('produces identical tick and bar sequences for identical seed without network calls', () => {
      const fixtureA = new DemoMarketFixture({ seed: 12345 });
      const fixtureB = new DemoMarketFixture({ seed: 12345 });

      const tickA1 = fixtureA.generateTick('IF2406.CFFEX');
      const tickB1 = fixtureB.generateTick('IF2406.CFFEX');

      expect(tickA1.last_price).toBe(tickB1.last_price);
      expect(tickA1.volume).toBe(tickB1.volume);
      expect(tickA1.source).toBe('demo_fixture');

      const barsA = fixtureA.generateHistoricalBars('IF2406.CFFEX', 5, '1m');
      const barsB = fixtureB.generateHistoricalBars('IF2406.CFFEX', 5, '1m');

      expect(barsA).toEqual(barsB);
      expect(barsA).toHaveLength(5);
      barsA.forEach((b) => {
        expect(b.high).toBeGreaterThanOrEqual(b.low);
        expect(b.high).toBeGreaterThanOrEqual(b.open);
        expect(b.high).toBeGreaterThanOrEqual(b.close);
        expect(b.low).toBeLessThanOrEqual(b.open);
        expect(b.low).toBeLessThanOrEqual(b.close);
      });
    });

    it('handles stale flag simulation', () => {
      const fixture = new DemoMarketFixture();
      expect(fixture.generateTick('600519.SSE').is_stale).toBe(false);

      fixture.setStale(true);
      expect(fixture.generateTick('600519.SSE').is_stale).toBe(true);
    });
  });

  describe('DTASK-006: Demo Matching Engine & Lifecycle', () => {
    let fixture: DemoMarketFixture;
    let engine: DemoMatchingEngine;

    beforeEach(() => {
      fixture = new DemoMarketFixture({ seed: 42 });
      engine = new DemoMatchingEngine(fixture);
    });

    it('executes a MARKET buy order immediately and produces order, trade, and events', () => {
      const result = engine.submitOrder({
        symbol: 'IF2406.CFFEX',
        side: 'BUY',
        order_type: 'MARKET',
        quantity: 2,
        client_request_id: 'req_001',
      });

      expect(result.order.status).toBe('FILLED');
      expect(result.order.filled_quantity).toBe(2);
      expect(result.trades).toHaveLength(1);
      expect(result.trades[0].quantity).toBe(2);
      expect(result.trades[0].mode).toBe('DEMO');
      expect(result.events.length).toBeGreaterThanOrEqual(2);
    });

    it('is idempotent: resubmitting same client_request_id returns existing order without re-trading', () => {
      const first = engine.submitOrder({
        symbol: 'IF2406.CFFEX',
        side: 'BUY',
        order_type: 'MARKET',
        quantity: 2,
        client_request_id: 'req_idempotent_test',
      });

      const second = engine.submitOrder({
        symbol: 'IF2406.CFFEX',
        side: 'BUY',
        order_type: 'MARKET',
        quantity: 2,
        client_request_id: 'req_idempotent_test',
      });

      expect(first.order.order_id).toBe(second.order.order_id);
      expect(engine.getTrades()).toHaveLength(1);
    });

    it('accepts limit order below market and allows cancellation', () => {
      const result = engine.submitOrder({
        symbol: 'IF2406.CFFEX',
        side: 'BUY',
        order_type: 'LIMIT',
        price: 3000.0, // Far below market 3500.0
        quantity: 1,
        client_request_id: 'req_limit_cancel',
      });

      expect(result.order.status).toBe('ACCEPTED');
      expect(result.trades).toHaveLength(0);

      const cancelRes = engine.cancelOrder(result.order.order_id);
      expect(cancelRes.order.status).toBe('CANCELLED');
    });

    it('rejects invalid orders with non-positive quantity or price', () => {
      const res = engine.submitOrder({
        symbol: 'IF2406.CFFEX',
        side: 'BUY',
        order_type: 'LIMIT',
        price: -10,
        quantity: 1,
        client_request_id: 'req_bad_price',
      });

      expect(res.order.status).toBe('REJECTED');
      expect(res.order.reject_code).toBe('INVALID_PRICE');
    });
  });

  describe('DTASK-007: Demo Data Isolation & Reset', () => {
    it('isolates DEMO and LIVE data in store and resets only DEMO data', () => {
      const store = new InMemoryTradingStore();
      const nowUtc = new Date().toISOString();

      const demoOrder: Order = {
        order_id: 'ord_demo_1',
        gateway_order_id: 'gtw_demo_1',
        strategy_id: 'UNASSIGNED',
        symbol: 'IF2406.CFFEX',
        side: 'BUY',
        offset: 'OPEN',
        order_type: 'LIMIT',
        price: 3500,
        quantity: 1,
        filled_quantity: 1,
        status: 'FILLED',
        submitted_at: nowUtc,
        updated_at: nowUtc,
        mode: 'DEMO',
        client_request_id: 'req_d1',
      };

      const liveOrder: Order = {
        order_id: 'ord_live_1',
        gateway_order_id: 'gtw_live_1',
        strategy_id: 'strat_live',
        symbol: 'IF2406.CFFEX',
        side: 'BUY',
        offset: 'OPEN',
        order_type: 'LIMIT',
        price: 3500,
        quantity: 1,
        filled_quantity: 1,
        status: 'FILLED',
        submitted_at: nowUtc,
        updated_at: nowUtc,
        mode: 'LIVE',
        client_request_id: 'req_l1',
      };

      store.saveOrder(demoOrder);
      store.saveOrder(liveOrder);

      expect(store.listOrders('DEMO')).toHaveLength(1);
      expect(store.listOrders('LIVE')).toHaveLength(1);

      const resetStats = store.resetDemoData();
      expect(resetStats.clearedOrders).toBe(1);

      expect(store.listOrders('DEMO')).toHaveLength(0);
      expect(store.listOrders('LIVE')).toHaveLength(1);
      expect(store.getOrder('LIVE', 'ord_live_1')).toEqual(liveOrder);
    });

    it('exports data with strict mode tagging', () => {
      const store = new InMemoryTradingStore();
      const exp = store.exportData('DEMO');
      expect(exp.mode).toBe('DEMO');
      expect(Array.isArray(exp.orders)).toBe(true);
      expect(Array.isArray(exp.trades)).toBe(true);
    });
  });
});
