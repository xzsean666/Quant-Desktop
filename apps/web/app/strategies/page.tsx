'use client';

import React, { useState, useMemo } from 'react';
import { useDesktop } from '../../lib/desktop-store';
import {
  TEMPLATE_MANIFESTS,
  StrategyAsset,
  ValidationReport,
  BacktestResult,
  ValidationIssue,
} from '@quant/trading';

export default function StrategiesPage() {
  const {
    mode,
    strategies,
    strategyAssets,
    validationReports,
    backtestResults,
    orders,
    trades,
    startStrategy,
    stopStrategy,
    validateStrategy,
    renderStrategy,
    runBacktest,
    runDemoSmoke,
    saveStrategyAsset,
    importStrategyAsset,
  } = useDesktop();

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<
    'lifecycle' | 'generator' | 'code_preview' | 'import_wizard' | 'backtest_audit'
  >('lifecycle');

  // Sub-tab in Lifecycle view (Orders vs Trades & PnL)
  const [lifecycleSubTab, setLifecycleSubTab] = useState<'orders' | 'trades'>('trades');

  // Selected Strategy in Lifecycle view
  const [selectedStrategyId, setSelectedStrategyId] = useState<string>(
    strategies[0]?.strategy_id ?? 'strat_dual_thrust_ema_atr'
  );

  // Generator State
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('dual_thrust_ema_atr');
  const [generatorValues, setGeneratorValues] = useState<Record<string, unknown>>(() => {
    const initial: Record<string, unknown> = {};
    const manifest = TEMPLATE_MANIFESTS.dual_thrust_ema_atr;
    manifest.parameters.forEach((p) => {
      initial[p.key] = p.default_value;
    });
    return initial;
  });
  const [generatedSource, setGeneratedSource] = useState<string>('');
  const [generatedSha256, setGeneratedSha256] = useState<string>('');
  const [activeGenParamGroup, setActiveGenParamGroup] = useState<string>('signal');

  // Import Wizard State
  const [importText, setImportText] = useState<string>(`"""
Custom Alpha Momentum Strategy
VeighNa CTA Strategy
"""
from vnpy.app.cta_strategy import CtaTemplate

class CustomAlphaStrategy(CtaTemplate):
    author = "Trader Alice"
    parameters = ["fast_window", "slow_window", "fixed_size"]
    variables = ["inited", "trading", "pos"]

    fast_window = 12
    slow_window = 26
    fixed_size = 2

    def on_init(self):
        self.load_bar(50)

    def on_start(self):
        pass

    def on_stop(self):
        self.cancel_all()

    def on_bar(self, bar):
        if not self.trading:
            return
        self.put_event()
`);
  const [importFileName, setImportFileName] = useState<string>('custom_alpha_strategy.py');
  const [activeImportReport, setActiveImportReport] = useState<ValidationReport | null>(null);

  // Live Confirmation Modal State
  const [liveConfirmModalOpen, setLiveConfirmModalOpen] = useState<boolean>(false);
  const [pendingLiveStrategyId, setPendingLiveStrategyId] = useState<string>('');
  const [liveChecklist, setLiveChecklist] = useState({
    acknowledgedRisks: false,
    verifiedBacktest: false,
    confirmedGateway: false,
  });

  // Action status feedback
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const selectedStrategy = strategies.find((s) => s.strategy_id === selectedStrategyId) ?? strategies[0];
  const selectedAsset = strategyAssets.find((a) => a.strategy_id === selectedStrategyId) ?? strategyAssets[0];
  const linkedOrders = orders.filter((o) => o.strategy_id === selectedStrategyId || (selectedStrategy && o.strategy_id === selectedStrategy.strategy_id));
  const linkedTrades = trades.filter((t) => t.strategy_id === selectedStrategyId || (selectedStrategy && t.strategy_id === selectedStrategy.strategy_id));
  const currentValidationReport = validationReports[selectedStrategyId];
  const currentBacktestResult = backtestResults[selectedStrategyId];

  const currentTemplateManifest = TEMPLATE_MANIFESTS[selectedTemplateId] || TEMPLATE_MANIFESTS.dual_thrust_ema_atr;

  // Handle template selection change
  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const manifest = TEMPLATE_MANIFESTS[templateId];
    if (manifest) {
      const newVals: Record<string, unknown> = {};
      manifest.parameters.forEach((p) => {
        newVals[p.key] = p.default_value;
      });
      setGeneratorValues(newVals);
      const rendered = renderStrategy(templateId, newVals);
      setGeneratedSource(rendered.source_text);
      setGeneratedSha256(rendered.source_sha256);
    }
  };

  // Handle parameter value change in generator
  const handleParamChange = (key: string, value: unknown) => {
    const updated = { ...generatorValues, [key]: value };
    setGeneratorValues(updated);
    const rendered = renderStrategy(selectedTemplateId, updated);
    setGeneratedSource(rendered.source_text);
    setGeneratedSha256(rendered.source_sha256);
  };

  // Run generator validation
  const handleValidateGenerator = () => {
    const rendered = renderStrategy(selectedTemplateId, generatorValues);
    const report = validateStrategy({
      strategyId: `strat_${selectedTemplateId}`,
      sourceText: rendered.source_text,
      sourcePath: `strategies/${selectedTemplateId}.py`,
      templateId: selectedTemplateId,
      parameterValues: generatorValues,
    });
    setFeedbackMessage({
      type: report.decision === 'PASS' || report.decision === 'PASS_WITH_WARNINGS' ? 'success' : 'error',
      text: `验证结果: ${report.decision}，检测到 ${report.static_findings.length} 个项目`,
    });
  };

  // Run backtest from generator or current strategy
  const handleRunBacktest = (stratId: string, templateId: string, vals: Record<string, unknown>) => {
    const manifest = TEMPLATE_MANIFESTS[templateId] || TEMPLATE_MANIFESTS.dual_thrust_ema_atr;
    const res = runBacktest({
      strategy_id: stratId,
      template_id: templateId,
      symbol: (vals.symbol as string) || manifest.default_symbol,
      dataset_id: 'demo_fixture_cffex_shfe',
      dataset_version: 'v2026.1',
      initial_capital: 1000000,
      commission_rate: Number(vals.commission_rate || 0.0003),
      commission_per_contract: 0,
      slippage_ticks: Number(vals.slippage_ticks || 1.0),
      multiplier: 300,
      price_tick: 0.2,
      parameters: vals,
    });
    setFeedbackMessage({
      type: 'success',
      text: `回测完成！总收益率: ${(res.metrics.total_return * 100).toFixed(2)}%，夏普比率: ${res.metrics.sharpe_ratio}，交易笔数: ${res.metrics.total_trades}`,
    });
    setActiveTab('backtest_audit');
  };

  // Run demo smoke
  const handleRunDemoSmoke = async (stratId: string, vals: Record<string, unknown>) => {
    setFeedbackMessage({ type: 'info', text: '正在进行 Demo 试运行撮合测试...' });
    const res = await runDemoSmoke({
      strategy_id: stratId,
      strategy_run_id: `run_smoke_${Date.now()}`,
      symbol: (vals.symbol as string) || 'IF2406.CFFEX',
      ticks_or_bars_count: 50,
      parameters: vals,
    });
    setFeedbackMessage({
      type: res.passed ? 'success' : 'error',
      text: `Demo 试运行完成！报单数: ${res.order_count}，成交数: ${res.filled_count}，已实现盈亏: ¥${res.realized_pnl}`,
    });
  };

  // Handle import wizard submission
  const handleImportSubmit = () => {
    const { asset, report } = importStrategyAsset(importText, importFileName);
    setActiveImportReport(report);
    setSelectedStrategyId(asset.strategy_id);
    setFeedbackMessage({
      type: report.decision === 'PASS' || report.decision === 'PASS_WITH_WARNINGS' ? 'success' : 'error',
      text: `导入策略 "${asset.name}" 解析完毕，评估结论: ${report.decision}`,
    });
  };

  // Handle start strategy with Live gate
  const handleStartStrategyClick = (stratId: string, name: string) => {
    if (mode === 'LIVE') {
      setPendingLiveStrategyId(stratId);
      setLiveChecklist({ acknowledgedRisks: false, verifiedBacktest: false, confirmedGateway: false });
      setLiveConfirmModalOpen(true);
      return;
    }
    startStrategy(stratId);
    setFeedbackMessage({ type: 'success', text: `策略 "${name}" 已成功启动` });
  };

  const confirmLiveStart = () => {
    if (!liveChecklist.acknowledgedRisks || !liveChecklist.verifiedBacktest || !liveChecklist.confirmedGateway) {
      alert('请勾选全部实盘安全确认条款后方可启动');
      return;
    }
    startStrategy(pendingLiveStrategyId);
    setLiveConfirmModalOpen(false);
    setFeedbackMessage({ type: 'success', text: `【实盘授权完成】策略已在 LIVE 实盘模式启动！` });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', height: 'calc(100vh - 110px)', overflow: 'hidden' }}>
      {/* Top Header & Metrics Banner */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '8px',
          border: '1px solid var(--border)',
          padding: '14px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>量化策略控制台与生成工场</h1>
            <span
              data-testid="strategy-session-mode-badge"
              style={{
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '4px',
                backgroundColor:
                  mode === 'LIVE' ? 'rgba(239, 68, 68, 0.15)' : mode === 'DRY_RUN' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                color: mode === 'LIVE' ? 'var(--danger)' : mode === 'DRY_RUN' ? 'var(--accent)' : 'var(--warning)',
                border: `1px solid ${mode === 'LIVE' ? 'var(--danger)' : mode === 'DRY_RUN' ? 'var(--accent)' : 'var(--warning)'}`,
              }}
            >
              {mode} 模式
            </span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '12px', margin: '4px 0 0 0' }}>
            本地优先策略生命周期管理、5 类成熟 CTA 模板参数化生成、无副作用 AST 安全审计与沙箱回测
          </p>
        </div>

        {/* Quick KPI stats */}
        <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>运行中策略</div>
            <div data-testid="kpi-running-strategies" style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
              {strategies.filter((s) => s.status === 'RUNNING').length} / {strategies.length}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>今日策略总盈亏</div>
            <div
              data-testid="kpi-today-pnl"
              style={{
                fontSize: '16px',
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
                color: strategies.reduce((a, b) => a + b.today_pnl, 0) >= 0 ? 'var(--success)' : 'var(--danger)',
              }}
            >
              ¥{strategies.reduce((a, b) => a + b.today_pnl, 0).toFixed(2)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>累计策略收益</div>
            <div data-testid="kpi-cum-pnl" style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
              ¥{strategies.reduce((a, b) => a + b.cumulative_pnl, 0).toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '6px', flexShrink: 0 }}>
        <button
          data-testid="tab-lifecycle"
          onClick={() => setActiveTab('lifecycle')}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: activeTab === 'lifecycle' ? 700 : 500,
            backgroundColor: activeTab === 'lifecycle' ? 'var(--accent-light)' : 'transparent',
            color: activeTab === 'lifecycle' ? 'var(--accent)' : 'var(--text-secondary)',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          📊 策略监控与生命周期
        </button>
        <button
          data-testid="tab-generator"
          onClick={() => {
            setActiveTab('generator');
            if (!generatedSource) {
              const rendered = renderStrategy(selectedTemplateId, generatorValues);
              setGeneratedSource(rendered.source_text);
              setGeneratedSha256(rendered.source_sha256);
            }
          }}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: activeTab === 'generator' ? 700 : 500,
            backgroundColor: activeTab === 'generator' ? 'var(--accent-light)' : 'transparent',
            color: activeTab === 'generator' ? 'var(--accent)' : 'var(--text-secondary)',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          ⚡ 可视化参数策略生成器
        </button>
        <button
          data-testid="tab-code-preview"
          onClick={() => {
            setActiveTab('code_preview');
            if (!generatedSource) {
              const rendered = renderStrategy(selectedTemplateId, generatorValues);
              setGeneratedSource(rendered.source_text);
              setGeneratedSha256(rendered.source_sha256);
            }
          }}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: activeTab === 'code_preview' ? 700 : 500,
            backgroundColor: activeTab === 'code_preview' ? 'var(--accent-light)' : 'transparent',
            color: activeTab === 'code_preview' ? 'var(--accent)' : 'var(--text-secondary)',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          💻 源码只读与 Diff 检查
        </button>
        <button
          data-testid="tab-import-wizard"
          onClick={() => setActiveTab('import_wizard')}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: activeTab === 'import_wizard' ? 700 : 500,
            backgroundColor: activeTab === 'import_wizard' ? 'var(--accent-light)' : 'transparent',
            color: activeTab === 'import_wizard' ? 'var(--accent)' : 'var(--text-secondary)',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          📥 导入 Python 策略向导
        </button>
        <button
          data-testid="tab-backtest-audit"
          onClick={() => setActiveTab('backtest_audit')}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: activeTab === 'backtest_audit' ? 700 : 500,
            backgroundColor: activeTab === 'backtest_audit' ? 'var(--accent-light)' : 'transparent',
            color: activeTab === 'backtest_audit' ? 'var(--accent)' : 'var(--text-secondary)',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          📈 回测报告与实盘门禁
        </button>
      </div>

      {/* Global Feedback Banner */}
      {feedbackMessage && (
        <div
          data-testid="strategy-feedback-banner"
          style={{
            padding: '8px 14px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 600,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor:
              feedbackMessage.type === 'success'
                ? 'rgba(16, 185, 129, 0.15)'
                : feedbackMessage.type === 'error'
                ? 'rgba(239, 68, 68, 0.15)'
                : 'rgba(59, 130, 246, 0.15)',
            color:
              feedbackMessage.type === 'success'
                ? 'var(--success)'
                : feedbackMessage.type === 'error'
                ? 'var(--danger)'
                : 'var(--accent)',
            border: `1px solid ${
              feedbackMessage.type === 'success'
                ? 'var(--success)'
                : feedbackMessage.type === 'error'
                ? 'var(--danger)'
                : 'var(--accent)'
            }`,
          }}
        >
          <span>{feedbackMessage.text}</span>
          <button
            onClick={() => setFeedbackMessage(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Tab Content Area */}
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {/* ========================================================================= */}
        {/* TAB 1: LIFECYCLE MANAGEMENT */}
        {/* ========================================================================= */}
        {activeTab === 'lifecycle' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '16px', height: '100%' }}>
            {/* Left: Strategy Table */}
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                overflowY: 'auto',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '14px', fontWeight: 700 }}>策略实例列表与运行状态</h2>
                <button
                  data-testid="btn-open-generator-shortcut"
                  onClick={() => setActiveTab('generator')}
                  style={{
                    fontSize: '12px',
                    padding: '4px 10px',
                    backgroundColor: 'var(--accent)',
                    color: '#fff',
                    borderRadius: '4px',
                    border: 'none',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  + 新建策略 (可视化生成)
                </button>
              </div>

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
                        <td style={{ padding: '10px 8px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{strat.version}</td>
                        <td style={{ padding: '10px 8px' }}>
                          <span
                            data-testid={`strategy-status-${strat.strategy_id}`}
                            style={{
                              fontSize: '11px',
                              padding: '2px 6px',
                              borderRadius: '3px',
                              backgroundColor: strat.status === 'RUNNING' ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-surface-elevated)',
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
                        <td style={{ padding: '10px 8px', display: 'flex', gap: '6px' }}>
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
                                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                                color: 'var(--danger)',
                                fontSize: '11px',
                                fontWeight: 600,
                                border: '1px solid var(--danger)',
                                cursor: 'pointer',
                              }}
                            >
                              停止
                            </button>
                          ) : (
                            <button
                              data-testid={`strategy-start-btn-${strat.strategy_id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartStrategyClick(strat.strategy_id, strat.name);
                              }}
                              style={{
                                padding: '3px 8px',
                                borderRadius: '3px',
                                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                                color: 'var(--success)',
                                fontSize: '11px',
                                fontWeight: 600,
                                border: '1px solid var(--success)',
                                cursor: 'pointer',
                              }}
                            >
                              启动
                            </button>
                          )}
                          <button
                            data-testid={`strategy-demo-smoke-btn-${strat.strategy_id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRunDemoSmoke(strat.strategy_id, strat.params);
                            }}
                            style={{
                              padding: '3px 8px',
                              borderRadius: '3px',
                              backgroundColor: 'rgba(245, 158, 11, 0.15)',
                              color: 'var(--warning)',
                              fontSize: '11px',
                              fontWeight: 600,
                              border: '1px solid var(--warning)',
                              cursor: 'pointer',
                            }}
                          >
                            Demo 试运行
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Linked Orders & Trades / PnL Attribution Section */}
              <div style={{ marginTop: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      data-testid="subtab-strategy-trades"
                      onClick={() => setLifecycleSubTab('trades')}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: lifecycleSubTab === 'trades' ? 700 : 500,
                        backgroundColor: lifecycleSubTab === 'trades' ? 'var(--accent-light)' : 'var(--bg-input)',
                        color: lifecycleSubTab === 'trades' ? 'var(--accent)' : 'var(--text-muted)',
                        border: '1px solid var(--border)',
                        cursor: 'pointer',
                      }}
                    >
                      💰 买卖成交与平仓盈亏明细 ({linkedTrades.length})
                    </button>
                    <button
                      data-testid="subtab-strategy-orders"
                      onClick={() => setLifecycleSubTab('orders')}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: lifecycleSubTab === 'orders' ? 700 : 500,
                        backgroundColor: lifecycleSubTab === 'orders' ? 'var(--accent-light)' : 'var(--bg-input)',
                        color: lifecycleSubTab === 'orders' ? 'var(--accent)' : 'var(--text-muted)',
                        border: '1px solid var(--border)',
                        cursor: 'pointer',
                      }}
                    >
                      📋 策略归属委托 ({linkedOrders.length})
                    </button>
                  </div>

                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    当前策略: <b>{selectedStrategy?.name}</b> ({selectedStrategyId})
                  </span>
                </div>

                {lifecycleSubTab === 'trades' ? (
                  <div style={{ border: '1px solid var(--border)', borderRadius: '6px', overflow: 'hidden' }}>
                    {/* Summary Ribbon */}
                    <div
                      style={{
                        display: 'flex',
                        gap: '16px',
                        padding: '8px 12px',
                        backgroundColor: 'var(--bg-input)',
                        borderBottom: '1px solid var(--border)',
                        fontSize: '11px',
                      }}
                    >
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>已实现总盈亏: </span>
                        <span
                          data-testid="strategy-realized-pnl-sum"
                          style={{
                            fontWeight: 700,
                            fontFamily: 'var(--font-mono)',
                            color: (selectedStrategy?.today_pnl ?? 0) >= 0 ? 'var(--success)' : 'var(--danger)',
                          }}
                        >
                          {(selectedStrategy?.today_pnl ?? 0) >= 0 ? '+' : ''}¥{(selectedStrategy?.today_pnl ?? 0).toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>成交总笔数: </span>
                        <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{linkedTrades.length} 笔</span>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>累计手续费: </span>
                        <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                          ¥{linkedTrades.reduce((acc, t) => acc + (t.fee || 0), 0).toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
                      <table data-testid="strategy-linked-trades-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-surface-elevated)' }}>
                            <th style={{ padding: '6px 8px' }}>成交时间</th>
                            <th style={{ padding: '6px 8px' }}>标的</th>
                            <th style={{ padding: '6px 8px' }}>买卖/开平</th>
                            <th style={{ padding: '6px 8px' }}>成交价格</th>
                            <th style={{ padding: '6px 8px' }}>数量</th>
                            <th style={{ padding: '6px 8px' }}>手续费</th>
                            <th style={{ padding: '6px 8px' }}>成交编号</th>
                          </tr>
                        </thead>
                        <tbody>
                          {linkedTrades.length === 0 ? (
                            <tr>
                              <td colSpan={7} style={{ padding: '18px', textAlign: 'center', color: 'var(--text-muted)' }}>
                                暂无该策略的买卖成交与平仓盈亏记录（可点击“Demo 试运行”生成仿真撮合成交）
                              </td>
                            </tr>
                          ) : (
                            linkedTrades.map((t) => (
                              <tr key={t.trade_id} style={{ borderBottom: '1px solid var(--border)' }}>
                                <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{t.traded_at?.slice(11, 19) || '14:30:00'}</td>
                                <td style={{ padding: '6px 8px', fontWeight: 600 }}>{t.symbol}</td>
                                <td style={{ padding: '6px 8px' }}>
                                  <span
                                    style={{
                                      padding: '2px 5px',
                                      borderRadius: '3px',
                                      fontSize: '10px',
                                      fontWeight: 700,
                                      backgroundColor: t.side === 'BUY' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                      color: t.side === 'BUY' ? 'var(--success)' : 'var(--danger)',
                                    }}
                                  >
                                    {t.side === 'BUY' ? '买入' : '卖出'}{t.offset === 'OPEN' ? '开仓' : t.offset === 'CLOSE' ? '平仓' : '平今'}
                                  </span>
                                </td>
                                <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>¥{t.price?.toFixed(1)}</td>
                                <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{t.quantity} 手</td>
                                <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>¥{t.fee?.toFixed(2) || '0.00'}</td>
                                <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', fontSize: '10px' }}>{t.trade_id}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '4px' }}>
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
                          <tr>
                            <td colSpan={6} style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                              暂无归属委托记录
                            </td>
                          </tr>
                        ) : (
                          linkedOrders.map((o) => (
                            <tr key={o.order_id} style={{ borderBottom: '1px solid var(--border)' }}>
                              <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{o.submitted_at.slice(11, 19)}</td>
                              <td style={{ padding: '6px 8px', fontWeight: 600 }}>{o.symbol}</td>
                              <td style={{ padding: '6px 8px', color: o.side === 'BUY' ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{o.side}</td>
                              <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>¥{o.price?.toFixed(1) ?? '市价'}</td>
                              <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{o.quantity}</td>
                              <td style={{ padding: '6px 8px' }}>{o.status}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Strategy Inspector & Security Details */}
            <div
              data-testid="strategy-params-inspector"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                overflowY: 'auto',
              }}
            >
              <h2 style={{ fontSize: '14px', fontWeight: 700 }}>策略运行元数据与安全凭证</h2>
              {selectedStrategy && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block' }}>策略 ID</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{selectedStrategy.strategy_id}</span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block' }}>源码 SHA-256 校验码</span>
                    <span
                      data-testid="inspector-source-sha256"
                      style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', wordBreak: 'break-all', color: 'var(--accent)' }}
                    >
                      {selectedAsset?.source_sha256 || 'sha256_mock_dual_thrust_01'}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block' }}>运行模式 / 生命周期状态</span>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '2px' }}>
                      <span style={{ fontWeight: 600, color: selectedStrategy.mode === 'DEMO' ? 'var(--warning)' : selectedStrategy.mode === 'DRY_RUN' ? 'var(--accent)' : 'var(--danger)' }}>
                        {selectedStrategy.mode}
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}>|</span>
                      <span style={{ fontWeight: 600, color: 'var(--success)' }}>
                        {selectedAsset?.lifecycle_status || 'VALIDATED'}
                      </span>
                    </div>
                  </div>

                  <div style={{ marginTop: '8px' }}>
                    <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>策略参数 JSON (运行中只读保护)</span>
                    <pre
                      data-testid="inspector-params-json"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        padding: '10px',
                        borderRadius: '4px',
                        border: '1px solid var(--border)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        color: 'var(--text-primary)',
                        maxHeight: '180px',
                        overflowX: 'auto',
                      }}
                    >
                      {JSON.stringify(selectedStrategy.params, null, 2)}
                    </pre>
                  </div>

                  {/* Actions for current selected strategy */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                    <button
                      data-testid="btn-inspector-backtest"
                      onClick={() => handleRunBacktest(selectedStrategy.strategy_id, selectedAsset?.template_id || 'dual_thrust_ema_atr', selectedStrategy.params)}
                      style={{
                        padding: '8px',
                        borderRadius: '4px',
                        backgroundColor: 'var(--bg-surface-elevated)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border)',
                        fontWeight: 600,
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      🚀 执行沙箱回测
                    </button>
                    <button
                      data-testid="btn-inspector-edit-in-gen"
                      onClick={() => {
                        if (selectedAsset?.template_id) {
                          setSelectedTemplateId(selectedAsset.template_id);
                          setGeneratorValues(selectedAsset.parameter_values);
                          setActiveTab('generator');
                        } else {
                          setActiveTab('code_preview');
                        }
                      }}
                      style={{
                        padding: '8px',
                        borderRadius: '4px',
                        backgroundColor: 'var(--accent-light)',
                        color: 'var(--accent)',
                        border: '1px solid var(--accent)',
                        fontWeight: 600,
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      ✏️ 在生成器中调参或查看代码
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: VISUAL STRATEGY GENERATOR */}
        {/* ========================================================================= */}
        {activeTab === 'generator' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '16px', height: '100%' }}>
            {/* Left: Parameter Matrix Form */}
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                overflowY: 'auto',
              }}
            >
              {/* Template Selection Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                    选择白名单策略模板
                  </label>
                  <select
                    data-testid="generator-template-select"
                    value={selectedTemplateId}
                    onChange={(e) => handleTemplateChange(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '6px',
                      border: '1px solid var(--border)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      fontWeight: 600,
                      minWidth: '320px',
                    }}
                  >
                    {Object.values(TEMPLATE_MANIFESTS).map((m) => (
                      <option key={m.template_id} value={m.template_id}>
                        {m.name} {!m.is_live_allowed_by_default ? '【实盘默认禁止】' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {!currentTemplateManifest.is_live_allowed_by_default && (
                  <span
                    data-testid="badge-live-blocked"
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '4px 8px',
                      borderRadius: '4px',
                      backgroundColor: 'rgba(239, 68, 68, 0.15)',
                      color: 'var(--danger)',
                      border: '1px solid var(--danger)',
                    }}
                  >
                    ⚠️ 网格策略默认禁止实盘
                  </span>
                )}
              </div>

              {/* Template Description */}
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                }}
              >
                <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>
                  策略逻辑简介 (v{currentTemplateManifest.version})
                </div>
                {currentTemplateManifest.description}
              </div>

              {/* Parameter Group Tabs */}
              <div style={{ display: 'flex', gap: '6px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                {[
                  { id: 'signal', name: '📈 信号参数 (Signal)' },
                  { id: 'filter', name: '🔍 过滤条件 (Filter)' },
                  { id: 'risk', name: '🛡️ 止损风控 (Risk)' },
                  { id: 'execution', name: '⚡ 执行方式 (Execution)' },
                  { id: 'data', name: '📊 行情数据 (Data)' },
                  { id: 'backtest', name: '💰 成本与滑点 (Cost)' },
                ].map((g) => (
                  <button
                    key={g.id}
                    data-testid={`param-group-tab-${g.id}`}
                    onClick={() => setActiveGenParamGroup(g.id)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: activeGenParamGroup === g.id ? 700 : 500,
                      backgroundColor: activeGenParamGroup === g.id ? 'var(--accent-light)' : 'transparent',
                      color: activeGenParamGroup === g.id ? 'var(--accent)' : 'var(--text-muted)',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    {g.name}
                  </button>
                ))}
              </div>

              {/* Parameter Inputs Matrix */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                {currentTemplateManifest.parameters
                  .filter((p) => p.group === activeGenParamGroup)
                  .map((param) => {
                    const currentVal = generatorValues[param.key] ?? param.default_value;
                    return (
                      <div
                        key={param.key}
                        data-testid={`param-field-${param.key}`}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                          padding: '8px',
                          borderRadius: '6px',
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <label style={{ fontSize: '12px', fontWeight: 600 }}>{param.name_cn}</label>
                          <span
                            style={{
                              fontSize: '10px',
                              padding: '1px 4px',
                              borderRadius: '3px',
                              backgroundColor:
                                param.risk_level === 'CRITICAL'
                                  ? 'rgba(239, 68, 68, 0.2)'
                                  : param.risk_level === 'HIGH'
                                  ? 'rgba(245, 158, 11, 0.2)'
                                  : 'rgba(59, 130, 246, 0.1)',
                              color:
                                param.risk_level === 'CRITICAL'
                                  ? 'var(--danger)'
                                  : param.risk_level === 'HIGH'
                                  ? 'var(--warning)'
                                  : 'var(--text-muted)',
                              fontFamily: 'var(--font-mono)',
                            }}
                          >
                            {param.risk_level}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          <code>{param.key}</code> {param.unit ? `(${param.unit})` : ''}
                        </div>

                        {/* Input Switch based on Type */}
                        {param.type === 'boolean' ? (
                          <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                              <input
                                type="radio"
                                name={`radio_${param.key}`}
                                checked={Boolean(currentVal) === true}
                                onChange={() => handleParamChange(param.key, true)}
                              />
                              开启 (True)
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                              <input
                                type="radio"
                                name={`radio_${param.key}`}
                                checked={Boolean(currentVal) === false}
                                onChange={() => handleParamChange(param.key, false)}
                              />
                              关闭 (False)
                            </label>
                          </div>
                        ) : param.type === 'enum' && param.options ? (
                          <select
                            data-testid={`input-${param.key}`}
                            value={String(currentVal)}
                            onChange={(e) => handleParamChange(param.key, e.target.value)}
                            style={{
                              padding: '6px',
                              borderRadius: '4px',
                              border: '1px solid var(--border)',
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--text-primary)',
                              fontSize: '12px',
                            }}
                          >
                            {param.options.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            data-testid={`input-${param.key}`}
                            type={param.type === 'int' || param.type === 'float' ? 'number' : 'text'}
                            step={param.step ?? (param.type === 'float' ? 0.1 : 1)}
                            min={param.min}
                            max={param.max}
                            value={String(currentVal)}
                            onChange={(e) => {
                              const v = param.type === 'int' || param.type === 'float' ? Number(e.target.value) : e.target.value;
                              handleParamChange(param.key, v);
                            }}
                            style={{
                              padding: '6px',
                              borderRadius: '4px',
                              border: '1px solid var(--border)',
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--text-primary)',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '12px',
                            }}
                          />
                        )}

                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {param.description}
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* Action Toolbar */}
              <div style={{ display: 'flex', gap: '10px', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
                <button
                  data-testid="btn-validate-generator"
                  onClick={handleValidateGenerator}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '4px',
                    backgroundColor: 'var(--accent)',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                >
                  ✓ 语法与参数校验
                </button>
                <button
                  data-testid="btn-backtest-generator"
                  onClick={() => handleRunBacktest(`strat_${selectedTemplateId}`, selectedTemplateId, generatorValues)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '4px',
                    backgroundColor: 'rgba(16, 185, 129, 0.15)',
                    color: 'var(--success)',
                    border: '1px solid var(--success)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                >
                  🚀 执行回测分析
                </button>
                <button
                  data-testid="btn-demo-smoke-generator"
                  onClick={() => handleRunDemoSmoke(`strat_${selectedTemplateId}`, generatorValues)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '4px',
                    backgroundColor: 'rgba(245, 158, 11, 0.15)',
                    color: 'var(--warning)',
                    border: '1px solid var(--warning)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                >
                  🧪 Demo 试运行
                </button>
                <button
                  data-testid="btn-save-draft-generator"
                  onClick={() => {
                    const rendered = renderStrategy(selectedTemplateId, generatorValues);
                    saveStrategyAsset({
                      strategy_id: `strat_${selectedTemplateId}`,
                      name: currentTemplateManifest.name,
                      version: '1.0.0',
                      author: currentTemplateManifest.author,
                      source_kind: 'GENERATED_TEMPLATE',
                      source_path: `strategies/${selectedTemplateId}.py`,
                      source_sha256: rendered.source_sha256,
                      source_text: rendered.source_text,
                      template_id: selectedTemplateId,
                      parameter_values: generatorValues,
                      requirements: ['vnpy_ctastrategy'],
                      validation_status: 'PASSED',
                      lifecycle_status: 'VALIDATED',
                      created_at: new Date().toISOString(),
                      updated_at: new Date().toISOString(),
                    });
                    setFeedbackMessage({ type: 'success', text: '策略参数与源码草稿保存成功！' });
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '4px',
                    backgroundColor: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                >
                  💾 保存为策略草稿
                </button>
              </div>
            </div>

            {/* Right: Realtime Generated Source Snippet */}
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                overflowY: 'auto',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '13px', fontWeight: 700 }}>生成 Python 代码预览 (只读)</h2>
                <button
                  onClick={() => setActiveTab('code_preview')}
                  style={{ fontSize: '11px', color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                >
                  全屏查看 ↗
                </button>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                SHA-256: {generatedSha256 ? generatedSha256.slice(0, 18) + '...' : '计算中...'}
              </div>
              <pre
                data-testid="generator-code-preview"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  padding: '10px',
                  borderRadius: '4px',
                  border: '1px solid var(--border)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  color: 'var(--text-primary)',
                  flex: 1,
                  overflowY: 'auto',
                  lineHeight: '1.4',
                }}
              >
                {generatedSource || '正在渲染 Python 策略...'}
              </pre>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: CODE PREVIEW & DIFF */}
        {/* ========================================================================= */}
        {activeTab === 'code_preview' && (
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderRadius: '8px',
              border: '1px solid var(--border)',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              height: '100%',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '14px', fontWeight: 700 }}>策略 Python 源代码只读预览与安全校验码</h2>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                  Quant Desktop 执行前对策略进行静态 AST 与沙箱隔离检查，源码只在本地沙箱内加载
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  data-testid="btn-copy-code"
                  onClick={() => {
                    navigator.clipboard?.writeText(generatedSource || selectedAsset?.source_text || '');
                    alert('策略源码已复制到剪贴板');
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  📋 复制源码
                </button>
                <button
                  data-testid="btn-download-py"
                  onClick={() => {
                    const text = generatedSource || selectedAsset?.source_text || '';
                    const blob = new Blob([text], { type: 'text/x-python;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `${selectedTemplateId}.py`;
                    link.click();
                    URL.revokeObjectURL(url);
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    backgroundColor: 'var(--accent)',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  ⬇️ 导出 .py 文件
                </button>
              </div>
            </div>

            {/* Code view with line numbers */}
            <div
              style={{
                flex: 1,
                border: '1px solid var(--border)',
                borderRadius: '6px',
                backgroundColor: 'var(--bg-input)',
                padding: '12px',
                overflowY: 'auto',
              }}
            >
              <pre
                data-testid="code-preview-viewer"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  lineHeight: '1.5',
                  color: 'var(--text-primary)',
                  margin: 0,
                }}
              >
                {generatedSource || selectedAsset?.source_text}
              </pre>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: IMPORT PYTHON STRATEGY WIZARD */}
        {/* ========================================================================= */}
        {activeTab === 'import_wizard' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '16px', height: '100%' }}>
            {/* Left: Input / Upload area */}
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                overflowY: 'auto',
              }}
            >
              <h2 style={{ fontSize: '14px', fontWeight: 700 }}>导入 Python 单文件策略 (.py)</h2>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
                支持导入遵循 VeighNa CTA <code>CtaTemplate</code> 规范的策略源码。导入后自动执行静态风险扫描与契约验证。
              </p>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                  策略文件名 (必须为 .py 结尾)
                </label>
                <input
                  data-testid="import-filename-input"
                  type="text"
                  value={importFileName}
                  onChange={(e) => setImportFileName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    borderRadius: '4px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                  }}
                />
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                  Python 源码内容 (支持粘贴或直接编辑)
                </label>
                <textarea
                  data-testid="import-source-textarea"
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  style={{
                    flex: 1,
                    minHeight: '260px',
                    padding: '10px',
                    borderRadius: '4px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    lineHeight: '1.4',
                    resize: 'none',
                  }}
                />
              </div>

              <button
                data-testid="btn-run-import-analysis"
                onClick={handleImportSubmit}
                style={{
                  padding: '10px',
                  borderRadius: '4px',
                  backgroundColor: 'var(--accent)',
                  color: '#fff',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                🔍 开始 AST 与安全隔离扫描
              </button>
            </div>

            {/* Right: Validation & AST Inspection Report */}
            <div
              data-testid="import-validation-report-panel"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                overflowY: 'auto',
              }}
            >
              <h2 style={{ fontSize: '14px', fontWeight: 700 }}>静态安全与契约扫描报告</h2>

              {activeImportReport ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-muted)' }}>安全评估结论</span>
                    <span
                      data-testid="import-decision-badge"
                      style={{
                        fontWeight: 700,
                        fontSize: '12px',
                        padding: '3px 8px',
                        borderRadius: '4px',
                        backgroundColor:
                          activeImportReport.decision === 'PASS' || activeImportReport.decision === 'PASS_WITH_WARNINGS'
                            ? 'rgba(16, 185, 129, 0.15)'
                            : 'rgba(239, 68, 68, 0.15)',
                        color:
                          activeImportReport.decision === 'PASS' || activeImportReport.decision === 'PASS_WITH_WARNINGS'
                            ? 'var(--success)'
                            : 'var(--danger)',
                        border: `1px solid ${
                          activeImportReport.decision === 'PASS' || activeImportReport.decision === 'PASS_WITH_WARNINGS'
                            ? 'var(--success)'
                            : 'var(--danger)'
                        }`,
                      }}
                    >
                      {activeImportReport.decision}
                    </span>
                  </div>

                  {/* AST summary */}
                  <div style={{ padding: '8px', borderRadius: '4px', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 600, marginBottom: '4px' }}>AST 解析摘要</div>
                    <div>主策略类: <b>{activeImportReport.parser.class_name || '未发现'}</b></div>
                    <div>代码行数: {activeImportReport.parser.line_count} 行</div>
                    <div>CTA 契约合法: {activeImportReport.contract.is_valid ? '✅ 是' : '❌ 否'}</div>
                    <div>提取参数: {activeImportReport.contract.parameters.join(', ') || '无'}</div>
                  </div>

                  {/* Static risk findings */}
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: '6px' }}>
                      安全风险与缺陷项 ({activeImportReport.static_findings.length})
                    </div>
                    {activeImportReport.static_findings.length === 0 ? (
                      <div style={{ color: 'var(--success)', padding: '6px', fontSize: '11px' }}>
                        ✅ 未检测到危险函数、Shell 调用或越界风险
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '200px', overflowY: 'auto' }}>
                        {activeImportReport.static_findings.map((issue, idx) => (
                          <div
                            key={idx}
                            style={{
                              padding: '6px 8px',
                              borderRadius: '4px',
                              backgroundColor: issue.severity === 'BLOCK' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                              border: `1px solid ${issue.severity === 'BLOCK' ? 'var(--danger)' : 'var(--warning)'}`,
                              fontSize: '11px',
                            }}
                          >
                            <div style={{ fontWeight: 600, color: issue.severity === 'BLOCK' ? 'var(--danger)' : 'var(--warning)' }}>
                              [{issue.severity}] {issue.code} {issue.location?.line ? `(第 ${issue.location.line} 行)` : ''}
                            </div>
                            <div style={{ marginTop: '2px' }}>{issue.message}</div>
                            {issue.remediation && (
                              <div style={{ color: 'var(--text-muted)', marginTop: '2px' }}>💡 建议: {issue.remediation}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center', padding: '30px' }}>
                  请在左侧输入或粘贴策略代码，并点击开始扫描
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: BACKTEST AUDIT & LIVE GATE */}
        {/* ========================================================================= */}
        {activeTab === 'backtest_audit' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '16px', height: '100%' }}>
            {/* Left: Backtest Performance Metrics & Trades */}
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                overflowY: 'auto',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ fontSize: '14px', fontWeight: 700 }}>
                    回测指标分析报告 ({selectedStrategy?.name})
                  </h2>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    Dataset: demo_fixture_cffex_shfe (v2026.1) | Timezone: Asia/Shanghai | 初始资金: ¥1,000,000
                  </div>
                </div>
                <button
                  data-testid="btn-re-run-backtest"
                  onClick={() => handleRunBacktest(selectedStrategyId, selectedAsset?.template_id || 'dual_thrust_ema_atr', selectedStrategy?.params || {})}
                  style={{
                    padding: '6px 12px',
                    backgroundColor: 'var(--accent)',
                    color: '#fff',
                    borderRadius: '4px',
                    border: 'none',
                    fontWeight: 600,
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                >
                  🔄 重新计算回测
                </button>
              </div>

              {/* 8 KPI Performance Cards */}
              {currentBacktestResult && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                  <div style={{ padding: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>累计收益率</div>
                    <div
                      data-testid="metric-total-return"
                      style={{
                        fontSize: '18px',
                        fontWeight: 700,
                        fontFamily: 'var(--font-mono)',
                        color: currentBacktestResult.metrics.total_return >= 0 ? 'var(--success)' : 'var(--danger)',
                      }}
                    >
                      {(currentBacktestResult.metrics.total_return * 100).toFixed(2)}%
                    </div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>最大回撤率</div>
                    <div
                      data-testid="metric-max-drawdown"
                      style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--danger)' }}
                    >
                      {(currentBacktestResult.metrics.max_drawdown * 100).toFixed(2)}%
                    </div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>夏普比率 (Sharpe)</div>
                    <div
                      data-testid="metric-sharpe-ratio"
                      style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}
                    >
                      {currentBacktestResult.metrics.sharpe_ratio.toFixed(2)}
                    </div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>索提诺比率 (Sortino)</div>
                    <div
                      data-testid="metric-sortino-ratio"
                      style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}
                    >
                      {currentBacktestResult.metrics.sortino_ratio.toFixed(2)}
                    </div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>胜率 (Win Rate)</div>
                    <div
                      data-testid="metric-win-rate"
                      style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}
                    >
                      {(currentBacktestResult.metrics.win_rate * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>盈亏比 (Profit Factor)</div>
                    <div
                      data-testid="metric-profit-factor"
                      style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}
                    >
                      {currentBacktestResult.metrics.profit_factor.toFixed(2)}
                    </div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>总成交笔数</div>
                    <div
                      data-testid="metric-total-trades"
                      style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}
                    >
                      {currentBacktestResult.metrics.total_trades}
                    </div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>期末净值权益</div>
                    <div
                      data-testid="metric-final-equity"
                      style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}
                    >
                      ¥{currentBacktestResult.metrics.final_equity.toLocaleString()}
                    </div>
                  </div>
                </div>
              )}

              {/* Trade History Table */}
              <div style={{ marginTop: '8px' }}>
                <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>回测成交记录清单</h3>
                <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '4px' }}>
                  <table data-testid="backtest-trades-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-input)' }}>
                        <th style={{ padding: '6px 8px' }}>入场时间</th>
                        <th style={{ padding: '6px 8px' }}>标的</th>
                        <th style={{ padding: '6px 8px' }}>方向</th>
                        <th style={{ padding: '6px 8px' }}>成交价</th>
                        <th style={{ padding: '6px 8px' }}>数量</th>
                        <th style={{ padding: '6px 8px' }}>盈亏 (元)</th>
                        <th style={{ padding: '6px 8px' }}>平仓原因</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentBacktestResult && currentBacktestResult.trades.length > 0 ? (
                        currentBacktestResult.trades.map((t) => (
                          <tr key={t.trade_id} style={{ borderBottom: '1px solid var(--border)' }}>
                            <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{t.entry_time.slice(11, 19)}</td>
                            <td style={{ padding: '6px 8px', fontWeight: 600 }}>{t.symbol}</td>
                            <td style={{ padding: '6px 8px', color: t.side === 'BUY' ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{t.side}</td>
                            <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>¥{t.price.toFixed(1)}</td>
                            <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{t.quantity}</td>
                            <td
                              style={{
                                padding: '6px 8px',
                                fontFamily: 'var(--font-mono)',
                                color: t.pnl >= 0 ? 'var(--success)' : 'var(--danger)',
                                fontWeight: 600,
                              }}
                            >
                              {t.pnl >= 0 ? '+' : ''}¥{t.pnl.toFixed(2)}
                            </td>
                            <td style={{ padding: '6px 8px' }}>{t.reason}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                            暂无回测交易记录
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right: Production Live Gate Checklist */}
            <div
              data-testid="production-live-gate-card"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                overflowY: 'auto',
              }}
            >
              <h2 style={{ fontSize: '14px', fontWeight: 700 }}>生产实盘准入门禁 (Live Gate)</h2>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                依据交易系统合规要求，策略启动进入 LIVE 真实交易前必须满足以下 7 项硬性门禁：
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                <div style={{ padding: '8px', borderRadius: '4px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--success)' }}>
                  ✅ 1. AST 与静态安全检查通过 (无 BLOCK 风险)
                </div>
                <div style={{ padding: '8px', borderRadius: '4px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--success)' }}>
                  ✅ 2. 策略依赖锁定于审核清单 (无未批准动态依赖)
                </div>
                <div style={{ padding: '8px', borderRadius: '4px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--success)' }}>
                  ✅ 3. 固定版本 Dataset 回测完成 (包含手续费与滑点)
                </div>
                <div style={{ padding: '8px', borderRadius: '4px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--success)' }}>
                  ✅ 4. Demo 试运行与撤单停止测试通过 (0 拒单)
                </div>
                <div style={{ padding: '8px', borderRadius: '4px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--success)' }}>
                  ✅ 5. 风险阈值未超限 (单笔风险与净持仓硬约束)
                </div>
                <div style={{ padding: '8px', borderRadius: '4px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--success)' }}>
                  ✅ 6. 柜台通道状态健康且行情新鲜 (无 Stale 延迟)
                </div>
                <div style={{ padding: '8px', borderRadius: '4px', backgroundColor: 'rgba(59, 130, 246, 0.1)', border: '1px solid var(--accent)' }}>
                  🔒 7. 用户二次实盘风险确认签署
                </div>
              </div>

              <button
                data-testid="btn-open-live-confirm-modal"
                onClick={() => {
                  setPendingLiveStrategyId(selectedStrategyId);
                  setLiveChecklist({ acknowledgedRisks: false, verifiedBacktest: false, confirmedGateway: false });
                  setLiveConfirmModalOpen(true);
                }}
                style={{
                  marginTop: '10px',
                  padding: '10px',
                  borderRadius: '4px',
                  backgroundColor: 'var(--danger)',
                  color: '#fff',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ⚠️ 申请实盘交易授权 (LIVE)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* LIVE 2-STEP CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {liveConfirmModalOpen && (
        <div
          data-testid="live-confirm-modal"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderRadius: '8px',
              border: '1px solid var(--danger)',
              padding: '24px',
              maxWidth: '520px',
              width: '90%',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--danger)' }}>
              <span style={{ fontSize: '20px' }}>⚠️</span>
              <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>【重要】实盘交易风险提示与最终授权确认</h2>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.5', margin: 0 }}>
              您正在请求将策略 <code>{pendingLiveStrategyId}</code> 启动至 <b>LIVE 真实实盘模式</b>。
              实盘模式下产生的所有报单、平仓与止损操作均将向真实期货/股票交易所发送并产生真实资金盈亏。
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }}>
                <input
                  data-testid="chk-live-acknowledged"
                  type="checkbox"
                  checked={liveChecklist.acknowledgedRisks}
                  onChange={(e) => setLiveChecklist({ ...liveChecklist, acknowledgedRisks: e.target.checked })}
                  style={{ marginTop: '2px' }}
                />
                <span>我已知悉量化交易市场波动风险，理解回测收益不代表未来实盘收益。</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }}>
                <input
                  data-testid="chk-live-verified-backtest"
                  type="checkbox"
                  checked={liveChecklist.verifiedBacktest}
                  onChange={(e) => setLiveChecklist({ ...liveChecklist, verifiedBacktest: e.target.checked })}
                  style={{ marginTop: '2px' }}
                />
                <span>我已仔细核对该策略的参数快照、止损止盈倍数与最大仓位硬上限。</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }}>
                <input
                  data-testid="chk-live-confirmed-gateway"
                  type="checkbox"
                  checked={liveChecklist.confirmedGateway}
                  onChange={(e) => setLiveChecklist({ ...liveChecklist, confirmedGateway: e.target.checked })}
                  style={{ marginTop: '2px' }}
                />
                <span>我已确认连接的实盘柜台通道与资金账户状态正常，且已设置自动撤单保护。</span>
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
              <button
                data-testid="btn-live-cancel"
                onClick={() => setLiveConfirmModalOpen(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '4px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                取消返回
              </button>
              <button
                data-testid="btn-live-confirm-submit"
                onClick={confirmLiveStart}
                disabled={!liveChecklist.acknowledgedRisks || !liveChecklist.verifiedBacktest || !liveChecklist.confirmedGateway}
                style={{
                  padding: '8px 16px',
                  borderRadius: '4px',
                  backgroundColor:
                    liveChecklist.acknowledgedRisks && liveChecklist.verifiedBacktest && liveChecklist.confirmedGateway
                      ? 'var(--danger)'
                      : 'var(--bg-surface-elevated)',
                  color:
                    liveChecklist.acknowledgedRisks && liveChecklist.verifiedBacktest && liveChecklist.confirmedGateway
                      ? '#fff'
                      : 'var(--text-muted)',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor:
                    liveChecklist.acknowledgedRisks && liveChecklist.verifiedBacktest && liveChecklist.confirmedGateway
                      ? 'pointer'
                      : 'not-allowed',
                }}
              >
                确认在 LIVE 实盘模式启动
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
