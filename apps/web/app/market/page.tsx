'use client';

import React, { useState } from 'react';
import { useDesktop } from '../../lib/desktop-store';
import { getExchangeSpec } from '@quant/trading';

export default function MarketPage() {
  const {
    instruments,
    selectedSymbol,
    setSelectedSymbol,
    currentTick,
    historicalBars,
    mode,
  } = useDesktop();

  const [interval, setInterval] = useState<'1m' | '5m' | '15m' | '1d'>('1m');
  const [exchangeFilter, setExchangeFilter] = useState<string>('ALL');

  const selectedInst = instruments.find((i) => i.symbol === selectedSymbol) ?? instruments[0];
  const exchangeCode = selectedSymbol.split('.')[1] ?? selectedInst?.exchange ?? 'CFFEX';
  const exchangeSpec = getExchangeSpec(exchangeCode);

  const filteredInstruments = instruments.filter((i) => {
    if (exchangeFilter === 'ALL') return true;
    if (exchangeFilter === 'FUTURES_CN') return ['CFFEX', 'SHFE', 'INE', 'DCE', 'CZCE', 'GFEX'].includes(i.exchange);
    if (exchangeFilter === 'STOCK_CN') return ['SSE', 'SZSE', 'BSE'].includes(i.exchange);
    if (exchangeFilter === 'OVERSEAS') return ['HKEX', 'CME', 'CBOT', 'NYMEX', 'COMEX', 'EUREX', 'ICE'].includes(i.exchange);
    return i.exchange === exchangeFilter;
  });

  // SVG Candlestick Chart calculations
  const minPrice = historicalBars.length > 0 ? Math.min(...historicalBars.map((b) => b.low)) : 3450;
  const maxPrice = historicalBars.length > 0 ? Math.max(...historicalBars.map((b) => b.high)) : 3550;
  const priceRange = maxPrice - minPrice || 1;

  const chartHeight = 280;
  const chartWidth = 650;
  const barWidth = Math.max(6, Math.floor(chartWidth / (historicalBars.length || 1)) - 4);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header Info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: 600 }}>实时行情与 K 线分析</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
            交易所：<strong style={{ color: 'var(--accent)' }}>{exchangeSpec?.nameCn ?? exchangeCode} ({exchangeCode})</strong> | 数据源：<strong>{currentTick?.source ?? 'demo_fixture'}</strong> | 市场时区：{currentTick?.market_timezone ?? 'Asia/Shanghai'} | 状态：
            <span style={{ color: currentTick?.is_stale ? 'var(--warning)' : 'var(--success)' }}>
              {currentTick?.is_stale ? '⚠️ 过期 (Stale)' : '● 实时 (Realtime)'}
            </span>
          </p>
        </div>

        {/* Interval Selector */}
        <div style={{ display: 'flex', gap: '4px', backgroundColor: 'var(--bg-surface-elevated)', padding: '3px', borderRadius: '4px' }}>
          {(['1m', '5m', '15m', '1d'] as const).map((int) => (
            <button
              key={int}
              data-testid={`interval-btn-${int}`}
              onClick={() => setInterval(int)}
              style={{
                padding: '4px 10px',
                borderRadius: '3px',
                fontSize: '11px',
                fontWeight: interval === int ? 600 : 400,
                backgroundColor: interval === int ? 'var(--accent)' : 'transparent',
                color: interval === int ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {int}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Left Watchlist, Center Candlestick Chart, Right Orderbook */}
      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr 260px', gap: '16px', height: 'calc(100vh - 160px)' }}>
        {/* Watchlist */}
        <div data-testid="watchlist-container" style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontWeight: 600, fontSize: '13px' }}>自选标的清单 ({filteredInstruments.length})</span>
            <select
              value={exchangeFilter}
              onChange={(e) => setExchangeFilter(e.target.value)}
              style={{ fontSize: '11px', padding: '3px 6px', backgroundColor: 'var(--bg-input)' }}
            >
              <option value="ALL">全部市场分类 (All)</option>
              <option value="FUTURES_CN">国内期货 (CFFEX/SHFE/INE/DCE/CZCE/GFEX)</option>
              <option value="STOCK_CN">国内证券 (SSE/SZSE/BSE)</option>
              <option value="OVERSEAS">海外与全球 (HKEX/CME/COMEX/NYMEX)</option>
            </select>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filteredInstruments.map((inst) => {
              const isSelected = inst.symbol === selectedSymbol;
              return (
                <div
                  key={inst.symbol}
                  data-testid={`watchlist-item-${inst.symbol}`}
                  onClick={() => setSelectedSymbol(inst.symbol)}
                  style={{
                    padding: '8px 12px',
                    borderBottom: '1px solid var(--border)',
                    cursor: 'pointer',
                    backgroundColor: isSelected ? 'var(--accent-light)' : 'transparent',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: '12px', color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                      {inst.symbol}
                    </span>
                    <span style={{ fontSize: '10px', padding: '1px 4px', borderRadius: '2px', backgroundColor: 'var(--bg-surface-elevated)', color: 'var(--text-muted)' }}>
                      {inst.exchange}
                    </span>
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{inst.name}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center: Candlestick Chart */}
        <div data-testid="market-chart-container" style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', padding: '16px' }}>
          {/* Symbol Quote Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <span style={{ fontSize: '18px', fontWeight: 700, marginRight: '12px' }}>{selectedInst?.name} ({selectedSymbol})</span>
              <span style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--success)' }}>
                {selectedInst?.currency === 'USD' ? '$' : selectedInst?.currency === 'HKD' ? 'HK$' : '¥'}
                {currentTick?.last_price.toFixed(selectedInst?.price_tick && selectedInst.price_tick < 0.01 ? 3 : selectedInst?.price_tick && selectedInst.price_tick < 0.1 ? 2 : 1) ?? '3500.0'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: 'var(--text-muted)' }}>
              <span>开: <strong style={{ color: 'var(--text-primary)' }}>{currentTick?.open_price.toFixed(1)}</strong></span>
              <span>高: <strong style={{ color: 'var(--success)' }}>{currentTick?.high_price.toFixed(1)}</strong></span>
              <span>低: <strong style={{ color: 'var(--danger)' }}>{currentTick?.low_price.toFixed(1)}</strong></span>
              <span>量: <strong style={{ color: 'var(--text-primary)' }}>{currentTick?.volume}</strong></span>
            </div>
          </div>

          {/* SVG Candlestick Rendering */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-input)', borderRadius: '4px', border: '1px solid var(--border)', position: 'relative', overflow: 'hidden' }}>
            <svg width="100%" height="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="none">
              {/* Horizontal Grid lines */}
              {[0.2, 0.4, 0.6, 0.8].map((ratio) => {
                const y = chartHeight * ratio;
                const price = maxPrice - priceRange * ratio;
                return (
                  <g key={ratio}>
                    <line x1="0" y1={y} x2={chartWidth} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
                    <text x="8" y={y - 4} fill="var(--text-muted)" fontSize="10" fontFamily="var(--font-mono)">
                      {price.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {/* Candlestick Bars */}
              {historicalBars.map((bar, idx) => {
                const x = idx * (chartWidth / historicalBars.length) + 6;
                const isUp = bar.close >= bar.open;
                const color = isUp ? 'var(--success)' : 'var(--danger)';

                const highY = chartHeight - ((bar.high - minPrice) / priceRange) * chartHeight;
                const lowY = chartHeight - ((bar.low - minPrice) / priceRange) * chartHeight;
                const openY = chartHeight - ((bar.open - minPrice) / priceRange) * chartHeight;
                const closeY = chartHeight - ((bar.close - minPrice) / priceRange) * chartHeight;

                const bodyY = Math.min(openY, closeY);
                const bodyHeight = Math.max(2, Math.abs(openY - closeY));

                return (
                  <g key={bar.bar_start}>
                    {/* Wick */}
                    <line x1={x + barWidth / 2} y1={highY} x2={x + barWidth / 2} y2={lowY} stroke={color} strokeWidth="1" />
                    {/* Body */}
                    <rect x={x} y={bodyY} width={barWidth} height={bodyHeight} fill={color} />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: 5-Level Order Book Depth Quotes */}
        <div data-testid="orderbook-depth" style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '12px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: '13px' }}>
            五档盘口 ({selectedInst?.exchange})
          </div>
          <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
            {/* Ask Quotes (5 to 1) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {(currentTick?.ask_depth ?? []).slice().reverse().map((level: { price: number; volume: number }, idx: number) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>卖 {5 - idx}</span>
                  <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{level.price.toFixed(1)}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{level.volume}</span>
                </div>
              ))}
            </div>

            {/* Current Spread Banner */}
            <div style={{ padding: '6px', textAlign: 'center', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: '4px', fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
              最新: {currentTick?.last_price.toFixed(1) ?? '3500.0'}
            </div>

            {/* Bid Quotes (1 to 5) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {(currentTick?.bid_depth ?? []).map((level: { price: number; volume: number }, idx: number) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>买 {idx + 1}</span>
                  <span style={{ color: 'var(--success)', fontWeight: 600 }}>{level.price.toFixed(1)}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{level.volume}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
