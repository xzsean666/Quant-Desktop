'use client';

import React, { useState, useEffect } from 'react';
import { useDesktop } from '../../lib/desktop-store';
import { getExchangeSpec, OrderOffset } from '@quant/trading';

export default function TradePage() {
  const {
    instruments,
    selectedSymbol,
    setSelectedSymbol,
    currentTick,
    orders,
    trades,
    positions,
    submitOrder,
    cancelOrder,
    mode,
  } = useDesktop();

  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [offset, setOffset] = useState<OrderOffset>('OPEN');
  const [orderType, setOrderType] = useState<'LIMIT' | 'MARKET'>('LIMIT');
  const [price, setPrice] = useState<number>(3500.0);
  const [quantity, setQuantity] = useState<number>(1);
  const [strategyId, setStrategyId] = useState<string>('UNASSIGNED');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const selectedInst = instruments.find((i) => i.symbol === selectedSymbol) ?? instruments[0];
  const exchangeCode = selectedSymbol.split('.')[1] ?? selectedInst?.exchange ?? 'CFFEX';
  const exchangeSpec = getExchangeSpec(exchangeCode);

  useEffect(() => {
    if (currentTick && orderType === 'LIMIT') {
      setPrice(currentTick.last_price);
    }
  }, [currentTick, selectedSymbol]);

  // If switching to an exchange with different offset rules, ensure offset is valid
  useEffect(() => {
    if (exchangeSpec?.offsetRule === 'SPLIT_TODAY_YEST' && offset === 'CLOSE') {
      setOffset('CLOSE_TODAY');
    } else if (exchangeSpec?.offsetRule === 'GENERIC_CLOSE' && (offset === 'CLOSE_TODAY' || offset === 'CLOSE_YESTERDAY')) {
      setOffset('CLOSE');
    }
  }, [exchangeCode, exchangeSpec?.offsetRule]);

  const multiplier = selectedInst?.multiplier ?? 300;
  const currentPrice = orderType === 'LIMIT' ? price : (currentTick?.last_price ?? 3500);
  const estimatedNotional = currentPrice * quantity * multiplier;
  const estimatedMargin = Math.round(estimatedNotional * (selectedInst?.type === 'STOCK' ? 1.0 : 0.12));
  const estimatedFee = Math.round(estimatedNotional * 0.00003 * 100) / 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'LIVE') {
      const confirmLive = confirm(`【实盘风险提示】确认报单？\n交易所: ${exchangeSpec?.nameCn ?? exchangeCode}\n标的: ${selectedSymbol}\n方向: ${side} ${offset}\n类型: ${orderType}\n价格: ${price}\n数量: ${quantity}`);
      if (!confirmLive) return;
    }

    try {
      setIsSubmitting(true);
      await submitOrder({
        symbol: selectedSymbol,
        side,
        offset,
        order_type: orderType,
        price: orderType === 'LIMIT' ? price : undefined,
        quantity,
        strategy_id: strategyId !== 'UNASSIGNED' ? strategyId : undefined,
      });
    } catch (err: any) {
      alert(`报单失败: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: '16px', minHeight: 'calc(100vh - 120px)' }}>
      {/* Left: Fast Order Entry Form */}
      <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600 }}>快速报单 (Order Entry)</h2>
          <span style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '3px', backgroundColor: 'var(--accent-light)', color: 'var(--accent)', fontWeight: 600 }}>
            {exchangeSpec?.nameCn ?? exchangeCode}
          </span>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Symbol Select */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>合约标的与交易所</label>
            <select
              data-testid="trade-symbol-select"
              value={selectedSymbol}
              onChange={(e) => setSelectedSymbol(e.target.value)}
              style={{ width: '100%' }}
            >
              {instruments.map((i) => (
                <option key={i.symbol} value={i.symbol}>
                  [{i.exchange}] {i.symbol} - {i.name}
                </option>
              ))}
            </select>
          </div>

          {/* Side (Buy / Sell) Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              data-testid="trade-buy-btn"
              type="button"
              onClick={() => setSide('BUY')}
              style={{
                padding: '8px',
                borderRadius: '4px',
                fontWeight: 600,
                backgroundColor: side === 'BUY' ? 'var(--success)' : 'var(--bg-input)',
                color: side === 'BUY' ? '#fff' : 'var(--text-secondary)',
                border: '1px solid var(--border)',
              }}
            >
              买入 / 多 (BUY)
            </button>
            <button
              data-testid="trade-sell-btn"
              type="button"
              onClick={() => setSide('SELL')}
              style={{
                padding: '8px',
                borderRadius: '4px',
                fontWeight: 600,
                backgroundColor: side === 'SELL' ? 'var(--danger)' : 'var(--bg-input)',
                color: side === 'SELL' ? '#fff' : 'var(--text-secondary)',
                border: '1px solid var(--border)',
              }}
            >
              卖出 / 空 (SELL)
            </button>
          </div>

          {/* Offset Selector (Dynamically adapted to Exchange Offset Rules) */}
          {exchangeSpec?.offsetRule === 'SPLIT_TODAY_YEST' ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <label style={{ fontSize: '11px', color: 'var(--text-muted)' }}>开平方向 (上期所/能源严格区分)</label>
                <span style={{ fontSize: '10px', color: 'var(--warning)' }}>⚠️ 必须指定平今/平昨</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                <button
                  data-testid="trade-open-btn"
                  type="button"
                  onClick={() => setOffset('OPEN')}
                  style={{
                    padding: '6px 4px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    backgroundColor: offset === 'OPEN' ? 'var(--bg-surface-elevated)' : 'transparent',
                    border: '1px solid var(--border)',
                    color: offset === 'OPEN' ? 'var(--accent)' : 'var(--text-muted)',
                    fontWeight: offset === 'OPEN' ? 600 : 400,
                  }}
                >
                  开仓
                </button>
                <button
                  type="button"
                  onClick={() => setOffset('CLOSE_TODAY')}
                  style={{
                    padding: '6px 4px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    backgroundColor: offset === 'CLOSE_TODAY' ? 'var(--bg-surface-elevated)' : 'transparent',
                    border: '1px solid var(--border)',
                    color: offset === 'CLOSE_TODAY' ? 'var(--accent)' : 'var(--text-muted)',
                    fontWeight: offset === 'CLOSE_TODAY' ? 600 : 400,
                  }}
                >
                  平今 (Today)
                </button>
                <button
                  type="button"
                  onClick={() => setOffset('CLOSE_YESTERDAY')}
                  style={{
                    padding: '6px 4px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    backgroundColor: offset === 'CLOSE_YESTERDAY' ? 'var(--bg-surface-elevated)' : 'transparent',
                    border: '1px solid var(--border)',
                    color: offset === 'CLOSE_YESTERDAY' ? 'var(--accent)' : 'var(--text-muted)',
                    fontWeight: offset === 'CLOSE_YESTERDAY' ? 600 : 400,
                  }}
                >
                  平昨 (Yest)
                </button>
              </div>
            </div>
          ) : exchangeSpec?.offsetRule === 'NOT_APPLICABLE' ? (
            <div style={{ padding: '8px 10px', backgroundColor: 'var(--bg-input)', borderRadius: '4px', border: '1px solid var(--border)', fontSize: '11px', color: 'var(--text-muted)' }}>
              📈 现货买卖：A股现货遵循 <strong style={{ color: 'var(--text-primary)' }}>T+1 制度</strong>，买入以 100 股为单位，无需开平标志。
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                data-testid="trade-open-btn"
                type="button"
                onClick={() => setOffset('OPEN')}
                style={{
                  padding: '6px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  backgroundColor: offset === 'OPEN' ? 'var(--bg-surface-elevated)' : 'transparent',
                  border: '1px solid var(--border)',
                  color: offset === 'OPEN' ? 'var(--accent)' : 'var(--text-muted)',
                  fontWeight: offset === 'OPEN' ? 600 : 400,
                }}
              >
                开仓 (Open)
              </button>
              <button
                data-testid="trade-close-btn"
                type="button"
                onClick={() => setOffset('CLOSE')}
                style={{
                  padding: '6px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  backgroundColor: offset === 'CLOSE' ? 'var(--bg-surface-elevated)' : 'transparent',
                  border: '1px solid var(--border)',
                  color: offset === 'CLOSE' ? 'var(--accent)' : 'var(--text-muted)',
                  fontWeight: offset === 'CLOSE' ? 600 : 400,
                }}
              >
                平仓 (Close)
              </button>
            </div>
          )}

          {/* Order Type */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>委托类型</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                data-testid="trade-limit-btn"
                type="button"
                onClick={() => setOrderType('LIMIT')}
                style={{
                  flex: 1,
                  padding: '6px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  backgroundColor: orderType === 'LIMIT' ? 'var(--accent)' : 'var(--bg-input)',
                  color: orderType === 'LIMIT' ? '#fff' : 'var(--text-secondary)',
                  border: '1px solid var(--border)',
                }}
              >
                限价单 (Limit)
              </button>
              <button
                data-testid="trade-market-btn"
                type="button"
                onClick={() => setOrderType('MARKET')}
                style={{
                  flex: 1,
                  padding: '6px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  backgroundColor: orderType === 'MARKET' ? 'var(--accent)' : 'var(--bg-input)',
                  color: orderType === 'MARKET' ? '#fff' : 'var(--text-secondary)',
                  border: '1px solid var(--border)',
                }}
              >
                市价单 (Market)
              </button>
            </div>
          </div>

          {/* Price (if Limit) */}
          {orderType === 'LIMIT' && (
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                委托价格 ({selectedInst?.currency ?? 'CNY'}) (最小跳动: {selectedInst?.price_tick ?? 0.2})
              </label>
              <input
                data-testid="trade-price-input"
                type="number"
                step={selectedInst?.price_tick ?? 0.2}
                value={price}
                onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
                required
              />
            </div>
          )}

          {/* Quantity */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
              委托数量 (手/股) (单笔限制: {selectedInst?.min_volume ?? 1} ~ {selectedInst?.max_volume ?? 100})
            </label>
            <input
              data-testid="trade-quantity-input"
              type="number"
              min={selectedInst?.min_volume ?? 1}
              max={selectedInst?.max_volume ?? 100000}
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
              style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
              required
            />
          </div>

          {/* Strategy Attribution */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>归属策略</label>
            <select
              data-testid="trade-strategy-select"
              value={strategyId}
              onChange={(e) => setStrategyId(e.target.value)}
              style={{ width: '100%' }}
            >
              <option value="UNASSIGNED">手动交易 (UNASSIGNED)</option>
              <option value="strat_dual_thrust_demo">DualThrust 股指趋势 (Demo)</option>
              <option value="strat_rbreaker_demo">R-Breaker 日内突破 (Demo)</option>
            </select>
          </div>

          {/* Estimation Summary */}
          <div style={{ padding: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '4px', border: '1px solid var(--border)', fontSize: '11px', color: 'var(--text-muted)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span>合约乘数 / 价值:</span>
              <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>x{multiplier} | ¥{estimatedNotional.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span>预估保证金 ({selectedInst?.type === 'STOCK' ? '全额' : '12%'}):</span>
              <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>¥{estimatedMargin.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>预估手续费:</span>
              <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>¥{estimatedFee.toFixed(2)}</span>
            </div>
          </div>

          {/* Submit Button */}
          <button
            data-testid="trade-submit-btn"
            type="submit"
            disabled={isSubmitting}
            style={{
              padding: '10px',
              borderRadius: '4px',
              fontWeight: 700,
              fontSize: '13px',
              backgroundColor: side === 'BUY' ? 'var(--success)' : 'var(--danger)',
              color: '#fff',
              marginTop: '4px',
            }}
          >
            {isSubmitting ? '提交中...' : `立即提交 [${exchangeCode}] ${side === 'BUY' ? '买入' : '卖出'} 委托 (${mode})`}
          </button>
        </form>

        {/* Exchange Rule Brief */}
        {exchangeSpec && (
          <div style={{ marginTop: 'auto', padding: '10px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: '4px', border: '1px solid var(--border)', fontSize: '11px' }}>
            <div style={{ fontWeight: 600, color: 'var(--accent)', marginBottom: '4px' }}>
              ℹ️ {exchangeSpec.nameCn} 规则提醒
            </div>
            <div style={{ color: 'var(--text-muted)', lineHeight: '1.4' }}>
              • 时区: {exchangeSpec.timezone} | 结算: {exchangeSpec.settlementRule}<br />
              • 限价: {exchangeSpec.priceLimitDescription}
            </div>
          </div>
        )}
      </div>

      {/* Right: Working Orders, Trades & Positions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto' }}>
        {/* Open Positions Table */}
        <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '14px' }}>
          <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}>当前持仓 (Positions)</h3>
          <table data-testid="positions-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '6px 8px' }}>标的代码</th>
                <th style={{ padding: '6px 8px' }}>多空方向</th>
                <th style={{ padding: '6px 8px' }}>持仓量</th>
                <th style={{ padding: '6px 8px' }}>开仓均价</th>
                <th style={{ padding: '6px 8px' }}>最新价</th>
                <th style={{ padding: '6px 8px' }}>未实现盈亏</th>
              </tr>
            </thead>
            <tbody>
              {positions.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)' }}>暂无持仓</td></tr>
              ) : (
                positions.map((p, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '6px 8px', fontWeight: 600 }}>{p.symbol}</td>
                    <td style={{ padding: '6px 8px', color: p.direction === 'LONG' ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{p.direction}</td>
                    <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{p.quantity}</td>
                    <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>¥{p.avg_price.toFixed(1)}</td>
                    <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>¥{p.last_price?.toFixed(1) ?? 'N/A'}</td>
                    <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)', color: (p.unrealized_pnl ?? 0) >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                      ¥{(p.unrealized_pnl ?? 0).toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Working & Historical Orders Table */}
        <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '14px' }}>
          <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}>全部委托状态 (Orders)</h3>
          <table data-testid="orders-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '6px 8px' }}>委托时间</th>
                <th style={{ padding: '6px 8px' }}>标的代码</th>
                <th style={{ padding: '6px 8px' }}>方向</th>
                <th style={{ padding: '6px 8px' }}>类型</th>
                <th style={{ padding: '6px 8px' }}>价格</th>
                <th style={{ padding: '6px 8px' }}>数量 / 成交</th>
                <th style={{ padding: '6px 8px' }}>状态</th>
                <th style={{ padding: '6px 8px' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)' }}>暂无委托</td></tr>
              ) : (
                orders.slice().reverse().map((o) => (
                  <tr key={o.order_id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{o.submitted_at.slice(11, 19)}</td>
                    <td style={{ padding: '6px 8px', fontWeight: 600 }}>{o.symbol}</td>
                    <td style={{ padding: '6px 8px', color: o.side === 'BUY' ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{o.side}</td>
                    <td style={{ padding: '6px 8px' }}>{o.order_type}</td>
                    <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>¥{o.price?.toFixed(1) ?? '市价'}</td>
                    <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{o.quantity} / {o.filled_quantity}</td>
                    <td style={{ padding: '6px 8px' }}>
                      <span style={{ fontSize: '10px', padding: '1px 6px', borderRadius: '3px', backgroundColor: 'var(--bg-surface-elevated)' }}>
                        {o.status}
                      </span>
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      {(o.status === 'ACCEPTED' || o.status === 'SUBMITTING' || o.status === 'PARTIALLY_FILLED') && (
                        <button
                          data-testid="cancel-order-btn"
                          onClick={() => {
                            if (confirm(`确认撤销委托 ${o.order_id}？`)) {
                              cancelOrder(o.order_id);
                            }
                          }}
                          style={{
                            padding: '2px 6px',
                            backgroundColor: 'var(--danger-bg)',
                            color: 'var(--danger)',
                            borderRadius: '3px',
                            fontSize: '11px',
                          }}
                        >
                          撤单
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
