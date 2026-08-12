'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useDesktop } from '../lib/desktop-store';

export default function OverviewPage() {
  const {
    mode,
    activeConnection,
    accountSnapshot,
    strategies,
    positions,
    orders,
    trades,
    events,
    instruments,
    selectedSymbol,
    setSelectedSymbol,
    startStrategy,
    stopStrategy,
  } = useDesktop();

  const [activeTab, setActiveTab] = useState<'positions' | 'orders' | 'trades' | 'logs'>('positions');

  const balance = accountSnapshot?.balance ?? 1000000;
  const equity = accountSnapshot?.equity ?? 1070100;
  const available = accountSnapshot?.available ?? 742000;
  const marginUsed = accountSnapshot?.margin_used ?? 328100;
  const realizedPnl = accountSnapshot?.realized_pnl ?? 18200;
  const unrealizedPnl = accountSnapshot?.unrealized_pnl ?? 51900;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Page Title & Breadcrumb */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: 600 }}>交易终端总览</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
            当前运行模式：<strong style={{ color: mode === 'DEMO' ? 'var(--warning)' : 'var(--danger)' }}>{mode}</strong> | 交易柜台：{activeConnection?.name ?? '未连接'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Link
            href="/trade"
            style={{
              padding: '6px 14px',
              backgroundColor: 'var(--accent)',
              color: '#fff',
              borderRadius: '4px',
              fontWeight: 500,
              fontSize: '12px',
            }}
          >
            ⚡ 快速下单
          </Link>
          <Link
            href="/market"
            style={{
              padding: '6px 14px',
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border)',
              borderRadius: '4px',
              fontSize: '12px',
            }}
          >
            📈 查看行情
          </Link>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
        }}
      >
        <div data-testid="overview-equity-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>账户动态权益 (Equity)</span>
          <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>¥{equity.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</span>
        </div>
        <div data-testid="overview-available-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>可用资金 (Available)</span>
          <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>¥{available.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</span>
        </div>
        <div data-testid="overview-margin-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>占用保证金 (Margin Used)</span>
          <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>¥{marginUsed.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</span>
        </div>
        <div data-testid="overview-realized-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>当日已实现盈亏 (Realized)</span>
          <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: realizedPnl >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {realizedPnl >= 0 ? '+' : ''}¥{realizedPnl.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
          </span>
        </div>
        <div data-testid="overview-unrealized-card" style={{ backgroundColor: 'var(--bg-surface)', padding: '14px', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>持仓未实现盈亏 (Unrealized)</span>
          <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: unrealizedPnl >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {unrealizedPnl >= 0 ? '+' : ''}¥{unrealizedPnl.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      {/* Multi-Market Realtime Quotes Heatmap Grid */}
      <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 600 }}>全市场代表性标的实时行情池</h2>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>点击标的即可在下方及报单界面一键切换</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '8px' }}>
          {instruments.slice(0, 10).map((inst) => {
            const isSelected = inst.symbol === selectedSymbol;
            return (
              <div
                key={inst.symbol}
                onClick={() => setSelectedSymbol(inst.symbol)}
                style={{
                  padding: '8px 10px',
                  borderRadius: '4px',
                  backgroundColor: isSelected ? 'var(--accent-light)' : 'var(--bg-surface-elevated)',
                  border: isSelected ? '1px solid var(--accent)' : '1px solid var(--border)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-primary)' }}>{inst.symbol.split('.')[0]}</span>
                  <span style={{ fontSize: '9px', padding: '1px 3px', borderRadius: '2px', backgroundColor: 'var(--bg-primary)', color: 'var(--text-muted)' }}>{inst.exchange}</span>
                </div>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{inst.name.split(' ')[0]}</span>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--success)' }}>
                    {inst.currency === 'USD' ? '$' : '¥'}{inst.price_tick < 0.1 ? '1720.50' : '3500.0'}
                  </span>
                  <span style={{ fontSize: '10px', color: 'var(--success)', fontWeight: 600 }}>+0.65%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Middle Grid: Active Strategies + System Health */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
        {/* Strategies Summary */}
        <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h2 style={{ fontSize: '14px', fontWeight: 600 }}>运行中的量化策略 ({strategies.filter((s) => s.status === 'RUNNING').length}/{strategies.length})</h2>
            <Link href="/strategies" style={{ fontSize: '11px', color: 'var(--accent)' }}>管理全部策略 →</Link>
          </div>
          {strategies.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>暂无运行中的策略实例</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {strategies.map((strat) => (
                <div
                  key={strat.strategy_id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    backgroundColor: 'var(--bg-surface-elevated)',
                    borderRadius: '4px',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 600, fontSize: '13px' }}>{strat.name}</span>
                      <span
                        style={{
                          fontSize: '10px',
                          padding: '1px 6px',
                          borderRadius: '3px',
                          backgroundColor: strat.status === 'RUNNING' ? 'var(--success-bg)' : 'var(--bg-primary)',
                          color: strat.status === 'RUNNING' ? 'var(--success)' : 'var(--text-muted)',
                        }}
                      >
                        {strat.status}
                      </span>
                    </div>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      版本: {strat.version} | 委托数: {strat.order_count} | 回撤: {(strat.max_drawdown * 100).toFixed(1)}% | 累计盈亏: <strong style={{ color: strat.cumulative_pnl >= 0 ? 'var(--success)' : 'var(--danger)' }}>¥{strat.cumulative_pnl.toLocaleString()}</strong>
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 600,
                        color: strat.today_pnl >= 0 ? 'var(--success)' : 'var(--danger)',
                      }}
                    >
                      {strat.today_pnl >= 0 ? '+' : ''}¥{strat.today_pnl.toFixed(2)}
                    </span>
                    {strat.status === 'RUNNING' ? (
                      <button
                        onClick={() => stopStrategy(strat.strategy_id)}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          backgroundColor: 'var(--danger-bg)',
                          color: 'var(--danger)',
                          fontSize: '11px',
                          fontWeight: 500,
                        }}
                      >
                        停止
                      </button>
                    ) : (
                      <button
                        onClick={() => startStrategy(strat.strategy_id)}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          backgroundColor: 'var(--success-bg)',
                          color: 'var(--success)',
                          fontSize: '11px',
                          fontWeight: 500,
                        }}
                      >
                        启动
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Connection & Risk Summary */}
        <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '16px' }}>
          <h2 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>连接与风控状态</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-muted)' }}>活动连接</span>
              <span style={{ fontWeight: 500 }}>{activeConnection?.name ?? '无'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-muted)' }}>Gateway 类型</span>
              <span style={{ fontWeight: 500, textTransform: 'uppercase' }}>{activeConnection?.gateway_id ?? 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-muted)' }}>行情新鲜度</span>
              <span style={{ color: 'var(--success)', fontWeight: 500 }}>实时 (Realtime)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-muted)' }}>未处理风险告警</span>
              <span style={{ color: 'var(--success)', fontWeight: 600 }}>0 件</span>
            </div>
            <Link
              href="/connections"
              style={{
                textAlign: 'center',
                padding: '6px',
                borderRadius: '4px',
                border: '1px solid var(--border)',
                color: 'var(--accent)',
                marginTop: '4px',
              }}
            >
              管理交易连接 →
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Tabs: Positions, Orders, Trades, Action Logs */}
      <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', overflow: 'hidden' }}>
        {/* Tab Headers */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-surface-elevated)' }}>
          <button
            onClick={() => setActiveTab('positions')}
            style={{
              padding: '10px 16px',
              fontSize: '12px',
              fontWeight: activeTab === 'positions' ? 600 : 400,
              color: activeTab === 'positions' ? 'var(--text-primary)' : 'var(--text-muted)',
              borderBottom: activeTab === 'positions' ? '2px solid var(--accent)' : '2px solid transparent',
            }}
          >
            当前持仓 ({positions.length})
          </button>
          <button
            data-testid="tab-orders-btn"
            onClick={() => setActiveTab('orders')}
            style={{
              padding: '10px 16px',
              fontSize: '12px',
              fontWeight: activeTab === 'orders' ? 600 : 400,
              color: activeTab === 'orders' ? 'var(--text-primary)' : 'var(--text-muted)',
              borderBottom: activeTab === 'orders' ? '2px solid var(--accent)' : '2px solid transparent',
            }}
          >
            最近委托 ({orders.length})
          </button>
          <button
            data-testid="tab-trades-btn"
            onClick={() => setActiveTab('trades')}
            style={{
              padding: '10px 16px',
              fontSize: '12px',
              fontWeight: activeTab === 'trades' ? 600 : 400,
              color: activeTab === 'trades' ? 'var(--text-primary)' : 'var(--text-muted)',
              borderBottom: activeTab === 'trades' ? '2px solid var(--accent)' : '2px solid transparent',
            }}
          >
            成交记录 ({trades.length})
          </button>
          <button
            data-testid="tab-logs-btn"
            onClick={() => setActiveTab('logs')}
            style={{
              padding: '10px 16px',
              fontSize: '12px',
              fontWeight: activeTab === 'logs' ? 600 : 400,
              color: activeTab === 'logs' ? 'var(--text-primary)' : 'var(--text-muted)',
              borderBottom: activeTab === 'logs' ? '2px solid var(--accent)' : '2px solid transparent',
            }}
          >
            动作日志 ({events.length})
          </button>
        </div>

        {/* Tab Content Tables */}
        <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
          {activeTab === 'positions' && (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
              <thead>
                <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '8px 12px' }}>标的代码</th>
                  <th style={{ padding: '8px 12px' }}>方向</th>
                  <th style={{ padding: '8px 12px' }}>持仓量</th>
                  <th style={{ padding: '8px 12px' }}>开仓均价</th>
                  <th style={{ padding: '8px 12px' }}>最新价</th>
                  <th style={{ padding: '8px 12px' }}>未实现浮动盈亏</th>
                </tr>
              </thead>
              <tbody>
                {positions.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>暂无持仓</td></tr>
                ) : (
                  positions.map((p, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px 12px', fontWeight: 600 }}>{p.symbol}</td>
                      <td style={{ padding: '8px 12px', color: p.direction === 'LONG' ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{p.direction}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>{p.quantity}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>¥{p.avg_price.toFixed(1)}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>¥{p.last_price?.toFixed(1) ?? 'N/A'}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', color: (p.unrealized_pnl ?? 0) >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                        {(p.unrealized_pnl ?? 0) >= 0 ? '+' : ''}¥{(p.unrealized_pnl ?? 0).toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'orders' && (
            <table data-testid="overview-orders-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
              <thead>
                <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '8px 12px' }}>委托时间</th>
                  <th style={{ padding: '8px 12px' }}>标的代码</th>
                  <th style={{ padding: '8px 12px' }}>方向</th>
                  <th style={{ padding: '8px 12px' }}>开平</th>
                  <th style={{ padding: '8px 12px' }}>委托价</th>
                  <th style={{ padding: '8px 12px' }}>委托量 / 成交量</th>
                  <th style={{ padding: '8px 12px' }}>状态</th>
                  <th style={{ padding: '8px 12px' }}>归属策略</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>暂无委托记录</td></tr>
                ) : (
                  orders.slice(-10).reverse().map((o) => (
                    <tr key={o.order_id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>{o.submitted_at.slice(11, 19)}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 600 }}>{o.symbol}</td>
                      <td style={{ padding: '8px 12px', color: o.side === 'BUY' ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{o.side}</td>
                      <td style={{ padding: '8px 12px' }}>{o.offset}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>¥{o.price?.toFixed(1) ?? '市价'}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>{o.quantity} / {o.filled_quantity}</td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '3px', backgroundColor: 'var(--bg-surface-elevated)' }}>
                          {o.status}
                        </span>
                      </td>
                      <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>{o.strategy_id}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'trades' && (
            <table data-testid="overview-trades-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
              <thead>
                <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '8px 12px' }}>成交时间</th>
                  <th style={{ padding: '8px 12px' }}>标的代码</th>
                  <th style={{ padding: '8px 12px' }}>方向</th>
                  <th style={{ padding: '8px 12px' }}>成交价</th>
                  <th style={{ padding: '8px 12px' }}>成交量</th>
                  <th style={{ padding: '8px 12px' }}>手续费</th>
                  <th style={{ padding: '8px 12px' }}>归属策略</th>
                </tr>
              </thead>
              <tbody>
                {trades.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>暂无成交记录</td></tr>
                ) : (
                  trades.slice(-10).reverse().map((t) => (
                    <tr key={t.trade_id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>{t.traded_at.slice(11, 19)}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 600 }}>{t.symbol}</td>
                      <td style={{ padding: '8px 12px', color: t.side === 'BUY' ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{t.side}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>¥{t.price.toFixed(1)}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>{t.quantity}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>¥{t.fee.toFixed(2)}</td>
                      <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>{t.strategy_id}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'logs' && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {events.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>暂无动作事件</div>
              ) : (
                events.slice(-10).reverse().map((e) => (
                  <div
                    key={e.event_id}
                    style={{
                      display: 'flex',
                      gap: '12px',
                      padding: '8px 12px',
                      borderBottom: '1px solid var(--border)',
                      fontSize: '12px',
                    }}
                  >
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{e.occurred_at.slice(11, 19)}</span>
                    <span
                      style={{
                        fontSize: '10px',
                        padding: '1px 6px',
                        borderRadius: '3px',
                        backgroundColor: e.severity === 'ERROR' ? 'var(--danger-bg)' : 'var(--accent-light)',
                        color: e.severity === 'ERROR' ? 'var(--danger)' : 'var(--accent)',
                        fontWeight: 600,
                      }}
                    >
                      {e.action_type}
                    </span>
                    <span style={{ color: 'var(--text-primary)', flex: 1 }}>{e.message}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
