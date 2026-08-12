import { describe, it, expect, beforeEach } from 'vitest';
import {
  GATEWAY_MANIFEST_REGISTRY,
  getGatewayManifest,
  listAllGatewayManifests,
  CtpGatewayAdapter,
  TradingService,
  InMemoryTradingStore,
} from '@quant/trading';

describe('Phase 3: vn.py Gateways & Trading Loop (DTASK-013 to DTASK-016)', () => {
  describe('DTASK-013 & DTASK-016: Gateway Manifest Registry & Capabilities', () => {
    it('contains all required P0, P1 and service gateways', () => {
      const manifests = listAllGatewayManifests();
      expect(manifests.length).toBeGreaterThanOrEqual(10);

      // P0 checks
      expect(getGatewayManifest('demo')).toBeDefined();
      expect(getGatewayManifest('ctp')?.category).toBe('futures');
      expect(getGatewayManifest('xtp')?.category).toBe('securities');
      expect(getGatewayManifest('tts')?.capabilities.simulated).toBe(true);

      // P1 checks
      expect(getGatewayManifest('mini')).toBeDefined();
      expect(getGatewayManifest('ib')?.category).toBe('overseas');

      // Data service checks
      expect(getGatewayManifest('rqdata')?.category).toBe('data');
      expect(getGatewayManifest('rqdata')?.capabilities.order).toBe(false);
      expect(getGatewayManifest('xt')?.category).toBe('data');
      expect(getGatewayManifest('rpc')?.category).toBe('service');
    });

    it('verifies that data services do not declare trading/order capability', () => {
      const rqdata = getGatewayManifest('rqdata')!;
      expect(rqdata.capabilities.order).toBe(false);
      expect(rqdata.capabilities.account).toBe(false);
    });
  });

  describe('DTASK-014: CTP Gateway Adapter', () => {
    let adapter: CtpGatewayAdapter;

    beforeEach(() => {
      adapter = new CtpGatewayAdapter('LIVE');
    });

    it('normalizes canonical symbols to CTP symbols', () => {
      expect(CtpGatewayAdapter.normalizeSymbol('IF2406.CFFEX')).toBe('IF2406');
      expect(CtpGatewayAdapter.toCanonicalSymbol('IF2406', 'CFFEX')).toBe('IF2406.CFFEX');
    });

    it('connects, places an order, emits trade and order events, and queries account', async () => {
      await adapter.connect(
        { user_id: '123456', broker_id: '9999' },
        { password: 'Password123' },
      );
      expect(adapter.isConnected()).toBe(true);

      const order = await adapter.submitOrder({
        symbol: 'IF2406.CFFEX',
        side: 'BUY',
        price: 3500,
        quantity: 1,
        client_request_id: 'req_ctp_01',
      });

      expect(order.status).toBe('FILLED');
      expect(order.symbol).toBe('IF2406.CFFEX');

      const account = await adapter.queryAccount();
      expect(account.balance).toBeGreaterThan(0);
      expect(account.account_id).toBe('****3456');

      const positions = await adapter.queryPositions();
      expect(positions).toHaveLength(1);
      expect(positions[0].symbol).toBe('IF2406.CFFEX');

      await adapter.disconnect();
      expect(adapter.isConnected()).toBe(false);
    });
  });

  describe('DTASK-015: End-to-End Trading Service Loop', () => {
    it('executes orders through trading service, saves orders/trades to store, and emits events', async () => {
      const store = new InMemoryTradingStore();
      const adapter = new CtpGatewayAdapter('LIVE');
      await adapter.connect({ user_id: '888888', broker_id: '9999' }, { password: 'pwd' });

      const service = new TradingService(store, 'LIVE');
      service.setGateway(adapter);

      const order = await service.submitOrder({
        symbol: 'IF2406.CFFEX',
        side: 'BUY',
        price: 3500,
        quantity: 2,
        strategy_id: 'strat_alpha',
        client_request_id: 'req_alpha_01',
      });

      expect(order.order_id).toBeDefined();
      expect(store.listOrders('LIVE')).toHaveLength(1);
      expect(store.listTrades('LIVE')).toHaveLength(1);
      expect(store.listEvents('LIVE')).toHaveLength(1);

      await service.syncAccountAndPositions();
      expect(store.getLatestAccountSnapshot('LIVE')).toBeDefined();
      expect(store.listPositions('LIVE')).toHaveLength(1);
    });
  });
});
