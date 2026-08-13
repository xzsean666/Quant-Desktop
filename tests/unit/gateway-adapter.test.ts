import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as path from 'node:path';
import { PythonSupervisor } from '@quant/desktop-runtime';
import { VnpyGatewayAdapter } from '@quant/trading';

describe('VnpyGatewayAdapter & Engine Bridge', () => {
  let supervisor: PythonSupervisor;
  let adapter: VnpyGatewayAdapter;

  beforeEach(async () => {
    const engineScript = path.resolve(__dirname, '../../runtime/python/engine/engine.py');
    supervisor = new PythonSupervisor({
      pythonExecutable: 'python3',
      engineScriptPath: engineScript,
      commandTimeoutMs: 10000,
    });
    await supervisor.start();
    adapter = new VnpyGatewayAdapter('ctp', supervisor);
  });

  afterEach(async () => {
    if (supervisor) {
      await supervisor.stop(true);
    }
  });

  it('connects to vn.py gateway and queries account info', async () => {
    expect(adapter.isConnected()).toBe(false);

    await adapter.connect(
      {
        user_id: 'test_user',
        password: 'password',
        broker_id: '9999',
      },
      {
        password: 'password',
      },
    );

    expect(adapter.isConnected()).toBe(true);

    const account = await adapter.queryAccount();
    expect(account.balance).toBe(1000000);
    expect(account.currency).toBe('CNY');
    expect(account.mode).toBe('LIVE');

    await adapter.disconnect();
    expect(adapter.isConnected()).toBe(false);
  });

  it('submits orders and cancels them safely via adapter', async () => {
    await adapter.connect(
      { user_id: '123456', password: 'secret' },
      { password: 'secret' },
    );

    const order = await adapter.submitOrder({
      symbol: 'rb2501',
      side: 'BUY',
      quantity: 2,
      price: 3650,
      client_request_id: 'req_order_001',
    });

    expect(order.order_id).toBe('req_order_001');
    expect(order.symbol).toBe('rb2501');
    expect(order.status).toBe('SUBMITTING');

    const cancelRes = await adapter.cancelOrder(order.order_id);
    expect(cancelRes.status).toBe('CANCELLED');
  });
});
