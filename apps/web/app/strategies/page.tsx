'use client';

import React, { useState } from 'react';
import { useDesktop } from '../../lib/desktop-store';
import { StrategyRun } from '@quant/trading';

export default function StrategiesPage() {
  const {
    strategies,
    startStrategy,
    stopStrategy,
    orders,
    mode,
  } = useDesktop();

  const [selectedStrategyId, setSelectedStrategyId] = useState<string>(
    strategies[0]?.strategy_id ?? 'strat_dual_thrust',
  );

  const selectedStrategy = strategies.find((s) => s.strategy_id === selectedStrategyId) ?? strategies[0];
  const linkedOrders = orders.filter((o) => o.strategy_id === selectedStrategyId);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '16px', height: 'calc(100vh - 120px)' }}>
      {/* Left: Strategy List & Lifecycle Management */}
      <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 600 }}>量化策略管理中心</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
              策略生命周期控制、运行参数配置与收益归因分析
            </p>
          </div>
        </div>

        {/* Strategy Table */}
        <table data-testid="strategies-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
              <th style={{ padding: '8px' }}>策略名称</th>
              <th style={{ padding: '8px' }}>版本</th>
              <th style={{ padding: '8px' }}>状态</th>
              <th style={{ padding: '8px' }}>今日盈亏</th>
              <th style={{ padding: '8px' }}>累计盈亏</th>
              <th style={{ padding: '8px' }}>最大回撤</th>
              <th style={{ padding: '8px' }}>委托数</th>
              <th style={{ padding: '8px' }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {strategies.map((strat) => {
              const isSelected = strat.strategy_id === selectedStrategyId;
              return (
                <tr
                  key={strat.strategy_id}
                  data-testid={`strategy-row-${strat.strategy_id}`}
                  onClick={() => setSelectedStrategyId(strat.strategy_id)}
                  style={{
                    borderBottom: '1px solid var(--border)',
                    cursor: 'pointer',
                    backgroundColor: isSelected ? 'var(--accent-light)' : 'transparent',
                  }}
                >
                  <td style={{ padding: '10px 8px', fontWeight: 600 }}>{strat.name}</td>
                  <td style={{ padding: '10px 8px', color: 'var(--text-muted)' }}>{strat.version}</td>
                  <td style={{ padding: '10px 8px' }}>
                    <span
                      data-testid={`strategy-status-${strat.strategy_id}`}
                      style={{
                        fontSize: '11px',
                        padding: '2px 6px',
                        borderRadius: '3px',
                        backgroundColor: strat.status === 'RUNNING' ? 'var(--success-bg)' : 'var(--bg-surface-elevated)',
                        color: strat.status === 'RUNNING' ? 'var(--success)' : 'var(--text-muted)',
                        fontWeight: 600,
                      }}
                    >
                      {strat.status}
                    </span>
                  </td>
                  <td style={{ padding: '10px 8px', fontFamily: 'var(--font-mono)', color: strat.today_pnl >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                    {strat.today_pnl >= 0 ? '+' : ''}¥{strat.today_pnl.toFixed(2)}
                  </td>
                  <td style={{ padding: '10px 8px', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                    ¥{strat.cumulative_pnl.toFixed(2)}
                  </td>
                  <td style={{ padding: '10px 8px', fontFamily: 'var(--font-mono)' }}>
                    {(strat.max_drawdown * 100).toFixed(1)}%
                  </td>
                  <td style={{ padding: '10px 8px', fontFamily: 'var(--font-mono)' }}>
                    {strat.order_count}
                  </td>
                  <td style={{ padding: '10px 8px' }}>
                    {strat.status === 'RUNNING' ? (
                      <button
                        data-testid={`strategy-stop-btn-${strat.strategy_id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          stopStrategy(strat.strategy_id);
                        }}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '3px',
                          backgroundColor: 'var(--danger-bg)',
                          color: 'var(--danger)',
                          fontSize: '11px',
                          fontWeight: 600,
                        }}
                      >
                        停止
                      </button>
                    ) : (
                      <button
                        data-testid={`strategy-start-btn-${strat.strategy_id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (mode === 'LIVE') {
                            const conf = confirm(`【实盘风险提示】确认在 LIVE 实盘模式下启动策略 "${strat.name}"？`);
                            if (!conf) return;
                          }
                          startStrategy(strat.strategy_id);
                        }}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '3px',
                          backgroundColor: 'var(--success-bg)',
                          color: 'var(--success)',
                          fontSize: '11px',
                          fontWeight: 600,
                        }}
                      >
                        启动
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Linked Orders for Selected Strategy */}
        <div style={{ marginTop: '16px' }}>
          <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
            策略关联委托 ({selectedStrategy?.name})
          </h3>
          <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '4px' }}>
            <table data-testid="strategy-linked-orders-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
              <thead>
                <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-input)' }}>
                  <th style={{ padding: '6px 8px' }}>时间</th>
                  <th style={{ padding: '6px 8px' }}>标的</th>
                  <th style={{ padding: '6px 8px' }}>方向</th>
                  <th style={{ padding: '6px 8px' }}>价格</th>
                  <th style={{ padding: '6px 8px' }}>数量</th>
                  <th style={{ padding: '6px 8px' }}>状态</th>
                </tr>
              </thead>
              <tbody>
                {linkedOrders.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)' }}>暂无关联委托</td></tr>
                ) : (
                  linkedOrders.map((o) => (
                    <tr key={o.order_id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{o.submitted_at.slice(11, 19)}</td>
                      <td style={{ padding: '6px 8px', fontWeight: 600 }}>{o.symbol}</td>
                      <td style={{ padding: '6px 8px', color: o.side === 'BUY' ? 'var(--success)' : 'var(--danger)' }}>{o.side}</td>
                      <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>¥{o.price?.toFixed(1) ?? '市价'}</td>
                      <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{o.quantity}</td>
                      <td style={{ padding: '6px 8px' }}>{o.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right: Selected Strategy Details & Parameter Inspector */}
      <div data-testid="strategy-params-inspector" style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h2 style={{ fontSize: '14px', fontWeight: 600 }}>策略参数与配置</h2>
        {selectedStrategy && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block' }}>策略 ID</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{selectedStrategy.strategy_id}</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block' }}>启动时间</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{selectedStrategy.started_at ? selectedStrategy.started_at.slice(0, 19).replace('T', ' ') : '未启动'}</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block' }}>运行模式</span>
              <span style={{ fontWeight: 600, color: selectedStrategy.mode === 'DEMO' ? 'var(--warning)' : selectedStrategy.mode === 'DRY_RUN' ? 'var(--accent)' : 'var(--danger)' }}>{selectedStrategy.mode}</span>
            </div>

            <div style={{ marginTop: '8px' }}>
              <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>策略参数 JSON (运行中只读)</span>
              <pre
                style={{
                  backgroundColor: 'var(--bg-input)',
                  padding: '10px',
                  borderRadius: '4px',
                  border: '1px solid var(--border)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  color: 'var(--text-primary)',
                  overflowX: 'auto',
                }}
              >
                {JSON.stringify(selectedStrategy.params, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
