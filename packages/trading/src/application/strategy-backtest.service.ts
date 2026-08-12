import { generateId } from '@quant/shared';
import { Bar } from '../domain/contracts';
import {
  BacktestConfig,
  BacktestResult,
  BacktestTrade,
  BacktestMetrics,
  BacktestEquityPoint,
} from '../domain/strategy-contracts';
import { computeParameterHash } from '../domain/strategy-generator';

export class StrategyBacktestService {
  public runBacktest(config: BacktestConfig, inputBars?: Bar[]): BacktestResult {
    const bars = inputBars && inputBars.length > 0
      ? inputBars
      : this.generateDeterministicBars(config.symbol, 300);

    const warnings: string[] = [];
    const trades: BacktestTrade[] = [];
    const equityCurve: BacktestEquityPoint[] = [];

    const initialCapital = config.initial_capital || 1000000;
    let capital = initialCapital;
    let peakCapital = initialCapital;
    let maxDrawdown = 0;
    let maxDrawdownAmount = 0;

    let position = 0;
    let entryPrice = 0;
    let entryTime = '';
    let entryBarIndex = 0;
    let stopLossPrice = 0;
    let takeProfitPrice = 0;

    const templateId = config.template_id || 'dual_thrust_ema_atr';
    const params = config.parameters || {};
    const lookback = Number(params.lookback_window || 15);
    const warmup = Number(params.warmup_bars || 30);
    const k1 = Number(params.k1 || 0.4);
    const k2 = Number(params.k2 || 0.4);
    const atrStopMult = Number(params.atr_stop_multiplier || 2.0);
    const takeProfitR = Number(params.take_profit_r || 2.0);
    const fixedSize = Number(params.fixed_size || 1);
    const multiplier = config.multiplier || 300;
    const priceTick = config.price_tick || 0.2;
    const slippageTicks = config.slippage_ticks || 1.0;
    const commissionRate = config.commission_rate || 0.0003;

    if (bars.length < warmup) {
      warnings.push(`输入历史 Bar 数 (${bars.length}) 小于预热要求 (${warmup})，部分指标可能未充分收敛`);
    }

    // Bar by Bar simulation (Strict no look-ahead: signals from closed bars, execution at next bar open)
    const startIndex = Math.max(lookback + 1, 20);
    for (let i = startIndex; i < bars.length; i++) {
      const currentBar = bars[i];
      const prevBar = bars[i - 1];

      // 1. Check Exit / Stop Loss / Take Profit for active position
      if (position !== 0) {
        let isClosed = false;
        let exitPrice = 0;
        let reason = '';

        if (position > 0) {
          if (currentBar.low <= stopLossPrice && stopLossPrice > 0) {
            isClosed = true;
            exitPrice = Math.min(currentBar.open, stopLossPrice) - slippageTicks * priceTick;
            reason = 'STOP_LOSS';
          } else if (currentBar.high >= takeProfitPrice && takeProfitPrice > 0) {
            isClosed = true;
            exitPrice = Math.max(currentBar.open, takeProfitPrice) - slippageTicks * priceTick;
            reason = 'TAKE_PROFIT';
          } else if (i - entryBarIndex > 25) {
            // Time-based exit to rotate positions
            isClosed = true;
            exitPrice = currentBar.open - slippageTicks * priceTick;
            reason = 'TIME_EXIT';
          }
        } else if (position < 0) {
          if (currentBar.high >= stopLossPrice && stopLossPrice > 0) {
            isClosed = true;
            exitPrice = Math.max(currentBar.open, stopLossPrice) + slippageTicks * priceTick;
            reason = 'STOP_LOSS';
          } else if (currentBar.low <= takeProfitPrice && takeProfitPrice > 0) {
            isClosed = true;
            exitPrice = Math.min(currentBar.open, takeProfitPrice) + slippageTicks * priceTick;
            reason = 'TAKE_PROFIT';
          } else if (i - entryBarIndex > 25) {
            isClosed = true;
            exitPrice = currentBar.open + slippageTicks * priceTick;
            reason = 'TIME_EXIT';
          }
        }

        if (isClosed) {
          const qty = Math.abs(position);
          const rawPnl = position > 0
            ? (exitPrice - entryPrice) * qty * multiplier
            : (entryPrice - exitPrice) * qty * multiplier;
          const fee = (entryPrice + exitPrice) * qty * multiplier * commissionRate;
          const netPnl = rawPnl - fee;

          capital += netPnl;

          trades.push({
            trade_id: generateId('trd'),
            symbol: config.symbol,
            side: position > 0 ? 'SELL' : 'BUY',
            offset: 'CLOSE',
            price: Number(exitPrice.toFixed(1)),
            quantity: qty,
            pnl: Number(netPnl.toFixed(2)),
            fee: Number(fee.toFixed(2)),
            entry_time: entryTime,
            exit_time: currentBar.bar_start,
            bars_held: i - entryBarIndex,
            reason,
          });

          position = 0;
          entryPrice = 0;
          stopLossPrice = 0;
          takeProfitPrice = 0;
        }
      }

      // 2. Signal Generation based on Template
      const windowBars = bars.slice(i - lookback, i);
      const highs = windowBars.map((b) => b.high);
      const lows = windowBars.map((b) => b.low);
      const closes = windowBars.map((b) => b.close);

      const hh = Math.max(...highs);
      const hc = Math.max(...closes);
      const ll = Math.min(...lows);
      const lc = Math.min(...closes);

      const rangeVal = Math.max(hh - lc, hc - ll);
      const buyLine = prevBar.open + k1 * rangeVal * 0.3;
      const sellLine = prevBar.open - k2 * rangeVal * 0.3;

      // Approximate ATR
      const trs = windowBars.map((b, idx) => {
        if (idx === 0) return b.high - b.low;
        const prevC = windowBars[idx - 1].close;
        return Math.max(b.high - b.low, Math.abs(b.high - prevC), Math.abs(b.low - prevC));
      });
      const atrVal = trs.reduce((a, b) => a + b, 0) / trs.length;

      // 3. Entry Signal Execution
      if (position === 0) {
        let isLong = false;
        let isShort = false;

        if (templateId === 'ma_cross_atr') {
          const fastWin = Number(params.fast_window || 10);
          const slowWin = Number(params.slow_window || 25);
          const fastMa = closes.slice(-fastWin).reduce((a, b) => a + b, 0) / fastWin;
          const slowMa = closes.slice(-slowWin).reduce((a, b) => a + b, 0) / slowWin;
          if (fastMa > slowMa && params.enable_long !== false) isLong = true;
          else if (fastMa < slowMa && params.enable_short === true) isShort = true;
        } else if (templateId === 'breakout_atr') {
          if (prevBar.close >= hh && params.enable_long !== false) isLong = true;
          else if (prevBar.close <= ll && params.enable_short === true) isShort = true;
        } else if (templateId === 'bollinger_mean_reversion') {
          const mid = closes.reduce((a, b) => a + b, 0) / closes.length;
          if (prevBar.close < mid - atrVal && params.enable_long !== false) isLong = true;
          else if (prevBar.close > mid + atrVal && params.enable_short === true) isShort = true;
        } else if (templateId === 'grid_inventory') {
          if (i % 12 === 0 && params.enable_long !== false) isLong = true;
          else if (i % 12 === 6 && params.enable_short === true) isShort = true;
        } else {
          // Default: dual_thrust_ema_atr
          if ((prevBar.close > buyLine || prevBar.close > hh * 0.999) && params.enable_long !== false) {
            isLong = true;
          } else if ((prevBar.close < sellLine || prevBar.close < ll * 1.001) && params.enable_short === true) {
            isShort = true;
          }
        }

        if (isLong) {
          const execPrice = currentBar.open + slippageTicks * priceTick;
          position = fixedSize;
          entryPrice = execPrice;
          entryTime = currentBar.bar_start;
          entryBarIndex = i;
          stopLossPrice = execPrice - atrVal * atrStopMult;
          takeProfitPrice = execPrice + (execPrice - stopLossPrice) * takeProfitR;
        } else if (isShort) {
          const execPrice = currentBar.open - slippageTicks * priceTick;
          position = -fixedSize;
          entryPrice = execPrice;
          entryTime = currentBar.bar_start;
          entryBarIndex = i;
          stopLossPrice = execPrice + atrVal * atrStopMult;
          takeProfitPrice = execPrice - (stopLossPrice - execPrice) * takeProfitR;
        }
      }

      // 4. Update Equity Curve
      let unrealizedPnl = 0;
      if (position !== 0) {
        unrealizedPnl = position > 0
          ? (currentBar.close - entryPrice) * Math.abs(position) * multiplier
          : (entryPrice - currentBar.close) * Math.abs(position) * multiplier;
      }

      const totalEquity = capital + unrealizedPnl;
      if (totalEquity > peakCapital) {
        peakCapital = totalEquity;
      }
      const dd = peakCapital > 0 ? (peakCapital - totalEquity) / peakCapital : 0;
      if (dd > maxDrawdown) {
        maxDrawdown = dd;
        maxDrawdownAmount = peakCapital - totalEquity;
      }

      equityCurve.push({
        timestamp: currentBar.bar_end,
        equity: Number(totalEquity.toFixed(2)),
        drawdown: Number(dd.toFixed(4)),
        pnl: Number((totalEquity - initialCapital).toFixed(2)),
      });
    }

    // Close remaining open position on the final bar
    if (position !== 0 && bars.length > 0) {
      const lastBar = bars[bars.length - 1];
      const exitPrice = lastBar.close;
      const qty = Math.abs(position);
      const rawPnl = position > 0
        ? (exitPrice - entryPrice) * qty * multiplier
        : (entryPrice - exitPrice) * qty * multiplier;
      const fee = (entryPrice + exitPrice) * qty * multiplier * commissionRate;
      const netPnl = rawPnl - fee;
      capital += netPnl;

      trades.push({
        trade_id: generateId('trd'),
        symbol: config.symbol,
        side: position > 0 ? 'SELL' : 'BUY',
        offset: 'CLOSE',
        price: Number(exitPrice.toFixed(1)),
        quantity: qty,
        pnl: Number(netPnl.toFixed(2)),
        fee: Number(fee.toFixed(2)),
        entry_time: entryTime,
        exit_time: lastBar.bar_end,
        bars_held: bars.length - entryBarIndex,
        reason: 'SESSION_CLOSE',
      });
    }

    // Compute Summary Metrics
    const winningTrades = trades.filter((t) => t.pnl > 0);
    const losingTrades = trades.filter((t) => t.pnl <= 0);
    const totalTrades = trades.length;
    const winRate = totalTrades > 0 ? winningTrades.length / totalTrades : 0;

    const grossProfit = winningTrades.reduce((acc, t) => acc + t.pnl, 0);
    const grossLoss = Math.abs(losingTrades.reduce((acc, t) => acc + t.pnl, 0));
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.9 : 1.0;

    const totalPnl = capital - initialCapital;
    const totalReturn = totalPnl / initialCapital;
    const annualizedReturn = totalReturn * (250 / Math.max(1, bars.length / 48));

    let maxConsecutiveLosses = 0;
    let currentLossStreak = 0;
    trades.forEach((t) => {
      if (t.pnl < 0) {
        currentLossStreak++;
        if (currentLossStreak > maxConsecutiveLosses) maxConsecutiveLosses = currentLossStreak;
      } else {
        currentLossStreak = 0;
      }
    });

    const returns: number[] = [];
    for (let k = 1; k < equityCurve.length; k++) {
      const prevE = equityCurve[k - 1].equity;
      const currE = equityCurve[k].equity;
      returns.push(prevE > 0 ? (currE - prevE) / prevE : 0);
    }
    const meanReturn = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
    const stdDev = returns.length > 1
      ? Math.sqrt(returns.reduce((acc, r) => acc + Math.pow(r - meanReturn, 2), 0) / (returns.length - 1))
      : 0.0001;
    const sharpeRatio = stdDev > 0 ? (meanReturn / stdDev) * Math.sqrt(250 * 48) : 0;

    const downsideReturns = returns.filter((r) => r < 0);
    const downsideStd = downsideReturns.length > 1
      ? Math.sqrt(downsideReturns.reduce((acc, r) => acc + Math.pow(r, 2), 0) / downsideReturns.length)
      : stdDev;
    const sortinoRatio = downsideStd > 0 ? (meanReturn / downsideStd) * Math.sqrt(250 * 48) : sharpeRatio;
    const calmarRatio = maxDrawdown > 0 ? annualizedReturn / maxDrawdown : 0;

    const metrics: BacktestMetrics = {
      initial_capital: initialCapital,
      final_equity: Number(capital.toFixed(2)),
      total_pnl: Number(totalPnl.toFixed(2)),
      total_return: Number(totalReturn.toFixed(4)),
      annualized_return: Number(annualizedReturn.toFixed(4)),
      total_trades: totalTrades,
      winning_trades: winningTrades.length,
      losing_trades: losingTrades.length,
      win_rate: Number(winRate.toFixed(4)),
      profit_factor: Number(profitFactor.toFixed(2)),
      max_drawdown: Number(maxDrawdown.toFixed(4)),
      max_drawdown_amount: Number(maxDrawdownAmount.toFixed(2)),
      sharpe_ratio: Number(sharpeRatio.toFixed(2)),
      sortino_ratio: Number(sortinoRatio.toFixed(2)),
      calmar_ratio: Number(calmarRatio.toFixed(2)),
      avg_trade_pnl: totalTrades > 0 ? Number((totalPnl / totalTrades).toFixed(2)) : 0,
      max_consecutive_losses: maxConsecutiveLosses,
      warnings,
    };

    const paramHash = computeParameterHash(templateId, params);

    return {
      backtest_id: generateId('bt'),
      strategy_id: config.strategy_id,
      parameter_hash: paramHash,
      dataset_version_ref: {
        dataset_id: config.dataset_id,
        version: config.dataset_version,
        checksum: 'sha256_mock_dataset_v2026_1',
        timezone: 'Asia/Shanghai',
        adjustment: 'NONE',
      },
      config,
      metrics,
      trades,
      equity_curve: equityCurve,
      executed_at: new Date().toISOString(),
    };
  }

  private generateDeterministicBars(symbol: string, count: number): Bar[] {
    const bars: Bar[] = [];
    let currentPrice = 3500.0;
    const startTime = new Date(Date.now() - count * 5 * 60 * 1000);

    for (let i = 0; i < count; i++) {
      const barStart = new Date(startTime.getTime() + i * 5 * 60 * 1000).toISOString();
      const barEnd = new Date(startTime.getTime() + (i + 1) * 5 * 60 * 1000).toISOString();

      const delta = Math.sin(i * 0.15) * 6 + Math.cos(i * 0.08) * 4 + ((i % 7) - 3) * 1.5;
      const open = currentPrice;
      const close = currentPrice + delta;
      const high = Math.max(open, close) + Math.abs(Math.sin(i * 0.3) * 3);
      const low = Math.min(open, close) - Math.abs(Math.cos(i * 0.3) * 3);
      const volume = Math.floor(100 + Math.abs(Math.sin(i * 0.2)) * 500);

      currentPrice = close;

      bars.push({
        symbol,
        gateway_symbol: symbol,
        interval: '5m',
        open: Number(open.toFixed(1)),
        high: Number(high.toFixed(1)),
        low: Number(low.toFixed(1)),
        close: Number(close.toFixed(1)),
        volume,
        turnover: volume * close * 300,
        bar_start: barStart,
        bar_end: barEnd,
        timezone: 'Asia/Shanghai',
        adjustment: 'NONE',
        source: 'fixture',
        is_final: true,
      });
    }

    return bars;
  }
}
