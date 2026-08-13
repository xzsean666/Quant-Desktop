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
  } = useDesktop();

  const [interval, setInterval] = useState<'1m' | '5m' | '15m' | '1d'>('1m');
  const [exchangeFilter, setExchangeFilter] = useState<string>('ALL');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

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

  const priceTick = selectedInst?.price_tick ?? 0.2;
  const decimals = priceTick < 0.01 ? 3 : priceTick < 0.1 ? 2 : 1;

  // Chart Coordinate Dimensions
  const svgWidth = 1000;
  const priceSvgHeight = 300;
  const volSvgHeight = 90;

  const pricePadTop = 20;
  const pricePadBottom = 280;
  const pricePlotH = pricePadBottom - pricePadTop;

  const volPadTop = 15;
  const volPadBottom = 80;
  const volPlotH = volPadBottom - volPadTop;

  // Compute price bounds with 15% vertical margin
  const displayTick = currentTick ?? {
    last_price: 3500.8,
    open_price: 3500.0,
    high_price: 3500.8,
    low_price: 3500.0,
    volume: 503,
  };

  const allLows = [...historicalBars.map((b) => b.low), displayTick.low_price, displayTick.last_price].filter((n) => typeof n === 'number' && !isNaN(n));
  const allHighs = [...historicalBars.map((b) => b.high), displayTick.high_price, displayTick.last_price].filter((n) => typeof n === 'number' && !isNaN(n));
  const rawMinPrice = allLows.length > 0 ? Math.min(...allLows) : 3480;
  const rawMaxPrice = allHighs.length > 0 ? Math.max(...allHighs) : 3520;
  const priceSpread = Math.max(priceTick * 10, rawMaxPrice - rawMinPrice);
  const vPad = priceSpread * 0.15;
  const minPrice = rawMinPrice - vPad;
  const maxPrice = rawMaxPrice + vPad;
  const priceRange = maxPrice - minPrice || 1;

  const priceToY = (p: number) => pricePadTop + (1 - (p - minPrice) / priceRange) * pricePlotH;

  // Find High and Low bar indices for visual callout pointers
  let highestBarIdx = 0;
  let lowestBarIdx = 0;
  historicalBars.forEach((bar, i) => {
    if (bar.high > (historicalBars[highestBarIdx]?.high ?? 0)) highestBarIdx = i;
    if (bar.low < (historicalBars[lowestBarIdx]?.low ?? Infinity)) lowestBarIdx = i;
  });

  // Volume calculations
  const maxVolume = historicalBars.length > 0 ? Math.max(...historicalBars.map((b) => b.volume), 1) : 1000;

  // Moving Averages calculation
  const calculateMA = (period: number) => {
    return historicalBars.map((bar, i, arr) => {
      if (i < period - 1) return null;
      const slice = arr.slice(i - period + 1, i + 1);
      const sum = slice.reduce((acc, cur) => acc + cur.close, 0);
      return sum / period;
    });
  };

  const ma5 = calculateMA(5);
  const ma10 = calculateMA(10);
  const ma20 = calculateMA(20);

  const numBars = historicalBars.length || 1;
  const step = svgWidth / numBars;
  const barWidth = Math.max(4, Math.min(13, step * 0.65));

  // Build MA SVG Path strings
  const buildMAPath = (maValues: (number | null)[]) => {
    let path = '';
    maValues.forEach((val, idx) => {
      if (val === null) return;
      const cx = idx * step + step / 2;
      const cy = Math.max(pricePadTop, Math.min(pricePadBottom, priceToY(val)));
      if (path === '') {
        path += `M ${cx} ${cy}`;
      } else {
        path += ` L ${cx} ${cy}`;
      }
    });
    return path;
  };

  const ma5Path = buildMAPath(ma5);
  const ma10Path = buildMAPath(ma10);
  const ma20Path = buildMAPath(ma20);

  const activeBar = hoveredIdx !== null && historicalBars[hoveredIdx] ? historicalBars[hoveredIdx] : null;
  const currentPrice = activeBar ? activeBar.close : displayTick.last_price;
  const openPrice = activeBar ? activeBar.open : displayTick.open_price;
  const priceChange = currentPrice - openPrice;
  const priceChangePct = openPrice > 0 ? (priceChange / openPrice) * 100 : 0;
  const isUpSession = priceChange >= 0;

  // China convention: Red (#ef4444) for Up / 阳线, Green (#10b981) for Down / 阴线
  const sessionColor = isUpSession ? '#ef4444' : '#10b981';

  // Grid steps for Y-Axis
  const gridRatios = [0, 0.25, 0.5, 0.75, 1.0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 106px)', gap: '8px' }}>
      {/* Header Info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '16px', fontWeight: 600 }}>实时行情与 K 线分析</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '1px' }}>
            交易所：<strong style={{ color: 'var(--accent)' }}>{exchangeSpec?.nameCn ?? exchangeCode} ({exchangeCode})</strong> | 数据源：<strong>{currentTick?.source ?? 'demo_fixture'}</strong> | 市场时区：{currentTick?.market_timezone ?? 'Asia/Shanghai'} | 配色：<strong style={{ color: '#ef4444' }}>红涨</strong><strong style={{ color: '#10b981' }}>绿跌</strong> (国内标准) | 状态：
            <span style={{ color: currentTick?.is_stale ? 'var(--warning)' : 'var(--success)' }}>
              {currentTick?.is_stale ? ' ⚠️ 过期 (Stale)' : ' ● 实时 (Realtime)'}
            </span>
          </p>
        </div>

        {/* Interval Selector */}
        <div style={{ display: 'flex', gap: '4px', backgroundColor: 'var(--bg-surface-elevated)', padding: '2px', borderRadius: '4px' }}>
          {(['1m', '5m', '15m', '1d'] as const).map((int) => (
            <button
              key={int}
              data-testid={`interval-btn-${int}`}
              onClick={() => setInterval(int)}
              style={{
                padding: '3px 8px',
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
      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr 260px', gap: '10px', height: 'calc(100vh - 125px)', maxHeight: 'calc(100vh - 125px)', minHeight: 0 }}>
        {/* Watchlist */}
        <div data-testid="watchlist-container" style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, overflow: 'hidden' }}>
          <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontWeight: 600, fontSize: '12px' }}>自选标的清单 ({filteredInstruments.length})</span>
            <select
              value={exchangeFilter}
              onChange={(e) => setExchangeFilter(e.target.value)}
              style={{ fontSize: '11px', padding: '2px 4px', backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)', borderRadius: '4px', border: '1px solid var(--border)' }}
            >
              <option value="ALL">全部市场分类 (All)</option>
              <option value="FUTURES_CN">国内期货 (CFFEX/SHFE/INE/DCE/CZCE/GFEX)</option>
              <option value="STOCK_CN">国内证券 (SSE/SZSE/BSE)</option>
              <option value="OVERSEAS">海外与全球 (HKEX/CME/COMEX/NYMEX)</option>
            </select>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
            {filteredInstruments.map((inst) => {
              const isSelected = inst.symbol === selectedSymbol;
              return (
                <div
                  key={inst.symbol}
                  data-testid={`watchlist-item-${inst.symbol}`}
                  onClick={() => {
                    setSelectedSymbol(inst.symbol);
                    setHoveredIdx(null);
                  }}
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

        {/* Center: Professional Candlestick & Volume Chart */}
        <div data-testid="market-chart-container" style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', padding: '10px 12px', gap: '6px', height: '100%', minHeight: 0, overflow: 'hidden' }}>
          {/* Symbol Quote Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontSize: '17px', fontWeight: 700 }}>{selectedInst?.name} ({selectedSymbol})</span>
              <span style={{ fontSize: '22px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: sessionColor }}>
                {selectedInst?.currency === 'USD' ? '$' : selectedInst?.currency === 'HKD' ? 'HK$' : '¥'}
                {currentPrice.toFixed(decimals)}
              </span>
              <span style={{ fontSize: '12px', fontWeight: 600, fontFamily: 'var(--font-mono)', color: sessionColor }}>
                {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(decimals)} ({priceChangePct >= 0 ? '+' : ''}{priceChangePct.toFixed(2)}%)
              </span>
            </div>
            <div style={{ display: 'flex', gap: '12px', fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              <span>开: <strong style={{ color: 'var(--text-primary)' }}>{(activeBar ? activeBar.open : displayTick.open_price).toFixed(decimals)}</strong></span>
              <span>高: <strong style={{ color: '#ef4444' }}>{(activeBar ? activeBar.high : displayTick.high_price).toFixed(decimals)}</strong></span>
              <span>低: <strong style={{ color: '#10b981' }}>{(activeBar ? activeBar.low : displayTick.low_price).toFixed(decimals)}</strong></span>
              <span>量: <strong style={{ color: 'var(--text-primary)' }}>{(activeBar ? activeBar.volume : displayTick.volume).toLocaleString()}</strong></span>
            </div>
          </div>

          {/* Indicator Legend Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', fontFamily: 'var(--font-mono)', padding: '0 2px' }}>
            <div style={{ display: 'flex', gap: '14px' }}>
              <span style={{ color: '#eab308', fontWeight: 600 }}>
                MA5: {ma5[hoveredIdx !== null ? hoveredIdx : ma5.length - 1]?.toFixed(decimals) ?? '--'}
              </span>
              <span style={{ color: '#38bdf8', fontWeight: 600 }}>
                MA10: {ma10[hoveredIdx !== null ? hoveredIdx : ma10.length - 1]?.toFixed(decimals) ?? '--'}
              </span>
              <span style={{ color: '#c084fc', fontWeight: 600 }}>
                MA20: {ma20[hoveredIdx !== null ? hoveredIdx : ma20.length - 1]?.toFixed(decimals) ?? '--'}
              </span>
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '10px' }}>
              周期: <strong>{interval}</strong> | 蜡烛数: <strong>{historicalBars.length}</strong>
            </div>
          </div>

          {/* Chart Wrapper: Dual Panes with Clear Separation */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minHeight: 0 }}>
            {/* PANE 1: Candlestick Price Window */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                backgroundColor: 'var(--bg-input)',
                borderRadius: '4px',
                border: '1px solid var(--border)',
                display: 'flex',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* SVG Price Chart */}
              <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                <svg
                  width="100%"
                  height="100%"
                  viewBox={`0 0 ${svgWidth} ${priceSvgHeight}`}
                  preserveAspectRatio="none"
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{ display: 'block' }}
                >
                  <defs>
                    <clipPath id="pricePlotClip">
                      <rect x="0" y="0" width={svgWidth} height={priceSvgHeight} />
                    </clipPath>
                  </defs>

                  {/* Horizontal Grid Lines */}
                  {gridRatios.map((ratio) => {
                    const y = pricePadTop + pricePlotH * ratio;
                    return (
                      <line
                        key={`grid-y-${ratio}`}
                        x1="0"
                        y1={y}
                        x2={svgWidth}
                        y2={y}
                        stroke="var(--border)"
                        strokeDasharray="4 4"
                        strokeWidth="1"
                        opacity="0.6"
                      />
                    );
                  })}

                  {/* Candlesticks Layer */}
                  <g clipPath="url(#pricePlotClip)">
                    {historicalBars.map((bar, idx) => {
                      const cx = idx * step + step / 2;
                      const x = cx - barWidth / 2;
                      const isUp = bar.close >= bar.open;
                      const candleColor = isUp ? '#ef4444' : '#10b981';

                      const highY = priceToY(bar.high);
                      const lowY = priceToY(bar.low);
                      const openY = priceToY(bar.open);
                      const closeY = priceToY(bar.close);

                      const bodyY = Math.min(openY, closeY);
                      const bodyH = Math.max(2, Math.abs(openY - closeY));

                      return (
                        <g key={`c-item-${bar.bar_start || idx}`}>
                          {/* Upper & Lower Shadow Wick */}
                          <line
                            x1={cx}
                            y1={highY}
                            x2={cx}
                            y2={lowY}
                            stroke={candleColor}
                            strokeWidth="1.4"
                          />
                          {/* Candle Body */}
                          <rect
                            x={x}
                            y={bodyY}
                            width={barWidth}
                            height={bodyH}
                            fill={candleColor}
                            rx={0.5}
                          />
                        </g>
                      );
                    })}

                    {/* Moving Average Curves */}
                    {ma5Path && <path d={ma5Path} fill="none" stroke="#eab308" strokeWidth="1.5" />}
                    {ma10Path && <path d={ma10Path} fill="none" stroke="#38bdf8" strokeWidth="1.5" />}
                    {ma20Path && <path d={ma20Path} fill="none" stroke="#c084fc" strokeWidth="1.5" />}

                    {/* Realtime Price Dashed Line */}
                    {(() => {
                      const lastY = Math.max(pricePadTop, Math.min(pricePadBottom, priceToY(displayTick.last_price)));
                      return (
                        <line
                          x1="0"
                          y1={lastY}
                          x2={svgWidth}
                          y2={lastY}
                          stroke="#38bdf8"
                          strokeDasharray="4 3"
                          strokeWidth="1"
                          strokeOpacity="0.5"
                        />
                      );
                    })()}

                    {/* High / Low Price Marker Callouts */}
                    {historicalBars.length > 0 && (
                      <>
                        {/* High Marker */}
                        {(() => {
                          const hBar = historicalBars[highestBarIdx];
                          if (!hBar) return null;
                          const hx = highestBarIdx * step + step / 2;
                          const hy = priceToY(hBar.high);
                          return (
                            <g>
                              <line x1={hx} y1={hy - 12} x2={hx} y2={hy - 2} stroke="#ef4444" strokeWidth="1" />
                              <text x={hx} y={hy - 15} fill="#ef4444" fontSize="9" fontFamily="var(--font-mono)" textAnchor="middle">
                                H: {hBar.high.toFixed(decimals)}
                              </text>
                            </g>
                          );
                        })()}

                        {/* Low Marker */}
                        {(() => {
                          const lBar = historicalBars[lowestBarIdx];
                          if (!lBar) return null;
                          const lx = lowestBarIdx * step + step / 2;
                          const ly = priceToY(lBar.low);
                          return (
                            <g>
                              <line x1={lx} y1={ly + 12} x2={lx} y2={ly + 2} stroke="#10b981" strokeWidth="1" />
                              <text x={lx} y={ly + 22} fill="#10b981" fontSize="9" fontFamily="var(--font-mono)" textAnchor="middle">
                                L: {lBar.low.toFixed(decimals)}
                              </text>
                            </g>
                          );
                        })()}
                      </>
                    )}
                  </g>

                  {/* Interactive Crosshair Area */}
                  {historicalBars.map((bar, idx) => {
                    const cx = idx * step + step / 2;
                    const slotX = idx * step;
                    const isHovered = hoveredIdx === idx;
                    const closeY = priceToY(bar.close);

                    return (
                      <g key={`p-slot-${idx}`}>
                        <rect
                          x={slotX}
                          y="0"
                          width={step}
                          height={priceSvgHeight}
                          fill="transparent"
                          cursor="crosshair"
                          onMouseEnter={() => setHoveredIdx(idx)}
                        />
                        {isHovered && (
                          <g pointerEvents="none">
                            <line x1={cx} y1="0" x2={cx} y2={priceSvgHeight} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" opacity="0.8" />
                            <line x1="0" y1={closeY} x2={svgWidth} y2={closeY} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" opacity="0.8" />
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Right Y-Axis Gutter for Price */}
              <div
                style={{
                  width: '68px',
                  borderLeft: '1px solid var(--border)',
                  position: 'relative',
                  backgroundColor: 'rgba(15, 23, 42, 0.75)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10px',
                  color: 'var(--text-muted)',
                  userSelect: 'none',
                }}
              >
                {gridRatios.map((ratio) => {
                  const price = maxPrice - priceRange * ratio;
                  const topPercent = ((pricePadTop + pricePlotH * ratio) / priceSvgHeight) * 100;
                  return (
                    <div
                      key={`y-label-${ratio}`}
                      style={{
                        position: 'absolute',
                        top: `${topPercent}%`,
                        transform: 'translateY(-50%)',
                        right: '6px',
                        lineHeight: 1,
                      }}
                    >
                      {price.toFixed(decimals)}
                    </div>
                  );
                })}

                {/* Realtime Last Price Glowing Badge */}
                {(() => {
                  const lastY = Math.max(pricePadTop, Math.min(pricePadBottom, priceToY(displayTick.last_price)));
                  const topPercent = (lastY / priceSvgHeight) * 100;
                  const badgeBg = isUpSession ? '#ef4444' : '#10b981';
                  return (
                    <div
                      style={{
                        position: 'absolute',
                        top: `${topPercent}%`,
                        transform: 'translateY(-50%)',
                        right: '4px',
                        backgroundColor: badgeBg,
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '10px',
                        padding: '2px 5px',
                        borderRadius: '3px',
                        boxShadow: `0 0 8px ${badgeBg}88`,
                        zIndex: 2,
                      }}
                    >
                      {displayTick.last_price.toFixed(decimals)}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* PANE 2: Volume Window with Header */}
            <div
              style={{
                height: '100px',
                minHeight: '100px',
                backgroundColor: 'var(--bg-input)',
                borderRadius: '4px',
                border: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Volume Header Bar */}
              <div
                style={{
                  height: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 8px',
                  fontSize: '9px',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-muted)',
                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                  backgroundColor: 'rgba(15, 23, 42, 0.4)',
                }}
              >
                <span>VOL (成交量): <strong style={{ color: 'var(--text-primary)' }}>{(activeBar ? activeBar.volume : displayTick.volume).toLocaleString()}</strong></span>
              </div>

              {/* Volume Plot & Right Gutter */}
              <div style={{ flex: 1, display: 'flex', position: 'relative', minHeight: 0 }}>
                {/* SVG Volume Histogram */}
                <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                  <svg
                    width="100%"
                    height="100%"
                    viewBox={`0 0 ${svgWidth} ${volSvgHeight}`}
                    preserveAspectRatio="none"
                    onMouseLeave={() => setHoveredIdx(null)}
                    style={{ display: 'block' }}
                  >
                    {/* Volume Histogram Bars */}
                    {historicalBars.map((bar, idx) => {
                      const cx = idx * step + step / 2;
                      const x = cx - barWidth / 2;
                      const isUp = bar.close >= bar.open;
                      const volColor = isUp ? '#ef4444' : '#10b981';
                      const volH = Math.max(2, (bar.volume / maxVolume) * volPlotH);
                      const volY = volPadBottom - volH;

                      return (
                        <rect
                          key={`vol-b-${bar.bar_start || idx}`}
                          x={x}
                          y={volY}
                          width={barWidth}
                          height={volH}
                          fill={volColor}
                          fillOpacity={0.85}
                          rx={0.5}
                        />
                      );
                    })}

                    {/* Volume Hover Column Crosshairs */}
                    {historicalBars.map((bar, idx) => {
                      const cx = idx * step + step / 2;
                      const slotX = idx * step;
                      const isHovered = hoveredIdx === idx;

                      return (
                        <g key={`v-slot-${idx}`}>
                          <rect
                            x={slotX}
                            y="0"
                            width={step}
                            height={volSvgHeight}
                            fill="transparent"
                            cursor="crosshair"
                            onMouseEnter={() => setHoveredIdx(idx)}
                          />
                          {isHovered && (
                            <line x1={cx} y1="0" x2={cx} y2={volSvgHeight} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" pointerEvents="none" opacity="0.8" />
                          )}
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Right Y-Axis Gutter for Volume */}
                <div
                  style={{
                    width: '68px',
                    borderLeft: '1px solid var(--border)',
                    position: 'relative',
                    backgroundColor: 'rgba(15, 23, 42, 0.75)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '9px',
                    color: 'var(--text-muted)',
                    userSelect: 'none',
                  }}
                >
                  <div style={{ position: 'absolute', top: `${(volPadTop / volSvgHeight) * 100}%`, right: '6px' }}>
                    {maxVolume.toLocaleString()}
                  </div>
                  <div style={{ position: 'absolute', top: `${(volPadBottom / volSvgHeight) * 100}%`, transform: 'translateY(-100%)', right: '6px' }}>
                    0
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Timeline Bar */}
            <div
              style={{
                height: '22px',
                borderRadius: '3px',
                backgroundColor: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 76px 0 12px',
                fontSize: '10px',
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-muted)',
              }}
            >
              {historicalBars.length > 0 ? (
                [0, 0.25, 0.5, 0.75, 1.0].map((ratio) => {
                  const idx = Math.min(
                    historicalBars.length - 1,
                    Math.floor((historicalBars.length - 1) * ratio)
                  );
                  const bar = historicalBars[idx];
                  if (!bar) return null;
                  const timeStr = bar.bar_start
                    ? new Date(bar.bar_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
                    : `${idx}m`;
                  return <span key={`time-tick-${idx}`}>{timeStr}</span>;
                })
              ) : (
                <span>09:30</span>
              )}
            </div>
          </div>
        </div>

        {/* Right: 5-Level Order Book Depth Quotes */}
        <div data-testid="orderbook-depth" style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, overflow: 'hidden' }}>
          <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: '12px' }}>
            五档盘口 ({selectedInst?.exchange})
          </div>
          <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
            {/* Ask Quotes (5 to 1) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {(currentTick?.ask_depth ?? []).slice().reverse().map((level: { price: number; volume: number }, idx: number) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>卖 {5 - idx}</span>
                  <span style={{ color: '#ef4444', fontWeight: 600 }}>{level.price.toFixed(decimals)}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{level.volume}</span>
                </div>
              ))}
            </div>

            {/* Current Spread Banner */}
            <div style={{ padding: '6px', textAlign: 'center', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: '4px', fontSize: '12px', fontWeight: 700, color: sessionColor }}>
              最新: {currentPrice.toFixed(decimals)}
            </div>

            {/* Bid Quotes (1 to 5) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {(currentTick?.bid_depth ?? []).map((level: { price: number; volume: number }, idx: number) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>买 {idx + 1}</span>
                  <span style={{ color: '#10b981', fontWeight: 600 }}>{level.price.toFixed(decimals)}</span>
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
