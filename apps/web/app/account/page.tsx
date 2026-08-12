'use client';

import React from 'react';
import { useDesktop } from '../../lib/desktop-store';

export default function AccountPage() {
  const { accountSnapshot, positions, mode } = useDesktop();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <h1 style={{ fontSize: '18px', fontWeight: 600 }}>交易账户与资金管理</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
          柜台资金对账、保证金缓冲与持仓明细 (Account Manager)
        </p>
      </div>

      {/* Account Snapshot Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
        <div data-testid="account-id-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>脱敏账户标识</span>
          <span data-testid="account-id-display" style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{accountSnapshot?.account_id ?? 'DEMO_****8888'}</span>
        </div>
        <div data-testid="account-balance-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>账户结存 (Balance)</span>
          <span style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>¥{(accountSnapshot?.balance ?? 1000000).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</span>
        </div>
        <div data-testid="account-equity-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>动态权益 (Equity)</span>
          <span style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>¥{(accountSnapshot?.equity ?? 1000000).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</span>
        </div>
        <div data-testid="account-available-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>可用资金 (Available)</span>
          <span style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>¥{(accountSnapshot?.available ?? 1000000).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</span>
        </div>
        <div data-testid="account-margin-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>占用保证金 (Margin Used)</span>
          <span style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>¥{(accountSnapshot?.margin_used ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</span>
        </div>
      </div>

      {/* Positions Table */}
      <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '16px' }}>
        <h2 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>持仓合约清单</h2>
        <table data-testid="account-positions-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
              <th style={{ padding: '8px' }}>标的代码</th>
              <th style={{ padding: '8px' }}>持仓方向</th>
              <th style={{ padding: '8px' }}>总持仓量</th>
              <th style={{ padding: '8px' }}>开仓均价</th>
              <th style={{ padding: '8px' }}>最新市价</th>
              <th style={{ padding: '8px' }}>持仓浮动盈亏</th>
              <th style={{ padding: '8px' }}>数据来源</th>
              <th style={{ padding: '8px' }}>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {positions.length === 0 ? (
              <tr><td colSpan={8} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>当前账户无持仓</td></tr>
            ) : (
              positions.map((p, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '8px', fontWeight: 600 }}>{p.symbol}</td>
                  <td style={{ padding: '8px', color: p.direction === 'LONG' ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{p.direction}</td>
                  <td style={{ padding: '8px', fontFamily: 'var(--font-mono)' }}>{p.quantity}</td>
                  <td style={{ padding: '8px', fontFamily: 'var(--font-mono)' }}>¥{p.avg_price.toFixed(1)}</td>
                  <td style={{ padding: '8px', fontFamily: 'var(--font-mono)' }}>¥{p.last_price?.toFixed(1) ?? 'N/A'}</td>
                  <td style={{ padding: '8px', fontFamily: 'var(--font-mono)', color: (p.unrealized_pnl ?? 0) >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                    ¥{(p.unrealized_pnl ?? 0).toFixed(2)}
                  </td>
                  <td style={{ padding: '8px', color: 'var(--text-muted)' }}>{p.source}</td>
                  <td style={{ padding: '8px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{p.as_of.slice(11, 19)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
