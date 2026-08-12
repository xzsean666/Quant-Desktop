'use client';

import React, { useState } from 'react';
import { useDesktop } from '../../lib/desktop-store';
import { PnlCalculator, StrategyPnlSummary } from '@quant/trading';

export default function PnlPage() {
  const { trades, positions, pnlPoints, mode } = useDesktop();

  const [filterStrategy, setFilterStrategy] = useState<string>('ALL');

  const filteredTrades = trades.filter((t) => {
    if (filterStrategy !== 'ALL' && (t.strategy_id || 'UNASSIGNED') !== filterStrategy) return false;
    return true;
  });

  const pnlCalculation = PnlCalculator.calculateRealizedPnl(filteredTrades);
  const totalUnrealized = PnlCalculator.calculateUnrealizedPnl(positions);
  const netTotalPnl = pnlCalculation.totalRealized + totalUnrealized;

  const strategiesList = Array.from(pnlCalculation.strategyBreakdown.values());

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: 600 }}>收益与绩效分析 (PnL Analytics)</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
            基于精确成交与费率的本地归因分析 (Calculation Version: {PnlCalculator.CALCULATION_VERSION})
          </p>
        </div>

        {/* Filter Bar */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <select
            data-testid="pnl-strategy-filter"
            value={filterStrategy}
            onChange={(e) => setFilterStrategy(e.target.value)}
            style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)' }}
          >
            <option value="ALL">全部策略与手工 (All)</option>
            <option value="strat_dual_thrust">DualThrust 股指趋势</option>
            <option value="strat_rbreaker">R-Breaker 日内突破</option>
            <option value="UNASSIGNED">手工未归因 (UNASSIGNED)</option>
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <div data-testid="pnl-net-total-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>总净收益 (Net PnL)</span>
          <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: netTotalPnl >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {netTotalPnl >= 0 ? '+' : ''}¥{netTotalPnl.toFixed(2)}
          </span>
        </div>
        <div data-testid="pnl-realized-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>已实现盈亏 (Realized)</span>
          <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: pnlCalculation.totalRealized >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {pnlCalculation.totalRealized >= 0 ? '+' : ''}¥{pnlCalculation.totalRealized.toFixed(2)}
          </span>
        </div>
        <div data-testid="pnl-unrealized-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>未实现浮动盈亏 (Unrealized)</span>
          <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: totalUnrealized >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {totalUnrealized >= 0 ? '+' : ''}¥{totalUnrealized.toFixed(2)}
          </span>
        </div>
        <div data-testid="pnl-fees-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>累计手续费 (Total Fees)</span>
          <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
            ¥{pnlCalculation.totalFees.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Strategy Breakdown Table */}
      <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '16px' }}>
        <h2 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>策略收益归因明细 (Attribution Breakdown)</h2>
        <table data-testid="pnl-breakdown-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
              <th style={{ padding: '8px' }}>归属策略 ID</th>
              <th style={{ padding: '8px' }}>成交笔数</th>
              <th style={{ padding: '8px' }}>产生手续费</th>
              <th style={{ padding: '8px' }}>已实现盈亏</th>
              <th style={{ padding: '8px' }}>策略总盈亏</th>
            </tr>
          </thead>
          <tbody>
            {strategiesList.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>暂无成交归因数据</td></tr>
            ) : (
              strategiesList.map((s: StrategyPnlSummary) => (
                <tr key={s.strategy_id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '8px', fontWeight: 600 }}>{s.strategy_id}</td>
                  <td style={{ padding: '8px', fontFamily: 'var(--font-mono)' }}>{s.trade_count}</td>
                  <td style={{ padding: '8px', fontFamily: 'var(--font-mono)' }}>¥{s.total_fees.toFixed(2)}</td>
                  <td style={{ padding: '8px', fontFamily: 'var(--font-mono)', color: s.realized_pnl >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                    {s.realized_pnl >= 0 ? '+' : ''}¥{s.realized_pnl.toFixed(2)}
                  </td>
                  <td style={{ padding: '8px', fontFamily: 'var(--font-mono)', fontWeight: 600, color: s.total_pnl >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                    {s.total_pnl >= 0 ? '+' : ''}¥{s.total_pnl.toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
