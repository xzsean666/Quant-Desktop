import { describe, it, expect, afterEach } from 'vitest';
import * as path from 'node:path';
import { PythonSupervisor } from '@quant/desktop-runtime';

describe('PythonSupervisor and Engine Integration', () => {
  let supervisor: PythonSupervisor | null = null;

  afterEach(async () => {
    if (supervisor) {
      await supervisor.stop(true);
      supervisor = null;
    }
  });

  it('starts Python engine, receives hello handshake, and answers health command', async () => {
    const engineScript = path.resolve(__dirname, '../../runtime/python/engine/engine.py');

    supervisor = new PythonSupervisor({
      pythonExecutable: 'python3',
      engineScriptPath: engineScript,
      commandTimeoutMs: 8000,
    });

    const helloMessage = await supervisor.start();
    expect(helloMessage.type).toBe('hello');
    expect(helloMessage.payload.vnpy_version).toBe('3.9.2');
    expect(supervisor.isReady()).toBe(true);

    // Health check command
    const healthRes = await supervisor.sendCommand('health');
    expect(healthRes.type).toBe('health_response');
    expect(healthRes.payload.ok).toBe(true);
    expect(healthRes.payload.paper_account_ready).toBe(true);
    expect(Array.isArray(healthRes.payload.gateways)).toBe(true);

    // Gateway probe command
    const probeRes = await supervisor.sendCommand('probe_gateway', {
      gateway_id: 'ctp',
      fields: { user_id: '123456', password: 'secretPassword' },
      environment: 'DEMO',
    });
    expect(probeRes.type).toBe('probe_result');
    expect(probeRes.payload.ok).toBe(true);
    expect(probeRes.payload.overall_status).toBe('CONNECTED');

    // Backtest command
    const backtestRes = await supervisor.sendCommand('run_backtest', {
      strategy_id: 'strat_test',
      class_name: 'DemoStrategy',
      symbol: 'IF2412',
      exchange: 'CFFEX',
      capital: 1000000,
    });
    expect(backtestRes.type).toBe('run_backtest_response');
    expect(typeof backtestRes.payload.total_return).toBe('number');
    expect(Array.isArray(backtestRes.payload.pnl_series)).toBe(true);

    // Graceful stop
    await supervisor.stop();
    expect(supervisor.getState()).toBe('STOPPED');
  }, 15000);
});
