'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useDesktop } from '../../lib/desktop-store';
import { SessionMode } from '@quant/trading';

export function DesktopShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    mode,
    setMode,
    isLicenseBypassed,
    licenseTier,
    activeConnection,
    resetDemoData,
    resetDryRunData,
    exportAuditData,
  } = useDesktop();

  const [currentTimeUtc, setCurrentTimeUtc] = useState<string>('');
  const [currentTimeBjt, setCurrentTimeBjt] = useState<string>('');
  const [showModeModal, setShowModeModal] = useState<boolean>(false);
  const [targetModeToConfirm, setTargetModeToConfirm] = useState<SessionMode>('LIVE');
  const [liveConfirmText, setLiveConfirmText] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      setCurrentTimeUtc(d.toISOString().slice(11, 19) + ' UTC');
      const bjt = new Date(d.getTime() + 8 * 3600 * 1000);
      setCurrentTimeBjt(bjt.toISOString().slice(11, 19) + ' BJT');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { href: '/', label: '总览', icon: '📊' },
    { href: '/market', label: '行情', icon: '📈' },
    { href: '/trade', label: '交易', icon: '⚡' },
    { href: '/strategies', label: '策略', icon: '🤖' },
    { href: '/account', label: '账户', icon: '💳' },
    { href: '/connections', label: '连接', icon: '🔌' },
    { href: '/pnl', label: 'PnL', icon: '💰' },
    { href: '/logs', label: '日志', icon: '📜' },
  ];

  const handleSelectMode = (targetMode: SessionMode) => {
    if (targetMode === mode) return;
    if (targetMode === 'LIVE') {
      setTargetModeToConfirm('LIVE');
      setShowModeModal(true);
    } else {
      setMode(targetMode);
    }
  };

  const confirmLiveSwitch = () => {
    if (liveConfirmText === 'CONFIRM_LIVE') {
      setMode('LIVE');
      setShowModeModal(false);
      setLiveConfirmText('');
    } else {
      alert('请输入精确的 "CONFIRM_LIVE" 确认切换到实盘模式');
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden' }}>
      {/* Left Sidebar */}
      <aside
        style={{
          width: '210px',
          minWidth: '210px',
          backgroundColor: 'var(--bg-surface)',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          {/* Logo / Brand */}
          <div
            style={{
              padding: '16px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Quant Desktop
              </span>
              <span
                style={{
                  fontSize: '10px',
                  padding: '2px 4px',
                  borderRadius: '3px',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  color: 'var(--text-muted)',
                }}
              >
                v1.1 MVP
              </span>
            </div>

            {/* License & Registration Status Banner */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 6px',
                borderRadius: '4px',
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                fontSize: '10px',
                color: 'var(--success)',
                fontWeight: 600,
              }}
              title="当前版本无需注册账号或输入授权码，已完全解锁全部 DEMO / DRY RUN / LIVE 交易与柜台对接功能"
            >
              <span>🟢</span>
              <span>免注册 / 免授权码体验版</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav style={{ padding: '8px' }}>
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              const testId = `nav-${item.href === '/' ? 'overview' : item.href.replace('/', '')}`;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-testid={testId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    marginBottom: '4px',
                    backgroundColor: isActive ? 'var(--accent-light)' : 'transparent',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: isActive ? 600 : 400,
                  }}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div style={{ padding: '12px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>
            Local Storage: 本机安全加密
          </div>
          <Link
            href="/admin/login"
            style={{
              display: 'block',
              fontSize: '11px',
              color: 'var(--text-muted)',
              textAlign: 'center',
              padding: '6px',
              borderRadius: '4px',
              border: '1px solid var(--border)',
            }}
          >
            ⚙️ Server Admin Console
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Top Header Status Bar */}
        <header
          style={{
            height: '48px',
            backgroundColor: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            gap: '16px',
          }}
        >
          {/* Left: Mode Switcher & Active Connection */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Mode Switcher Group */}
            <div
              style={{
                display: 'flex',
                backgroundColor: 'var(--bg-input)',
                borderRadius: '5px',
                border: '1px solid var(--border)',
                padding: '2px',
                gap: '2px',
              }}
            >
              <button
                data-testid="mode-demo-btn"
                onClick={() => handleSelectMode('DEMO')}
                style={{
                  padding: '3px 8px',
                  borderRadius: '3px',
                  fontSize: '11px',
                  fontWeight: 600,
                  backgroundColor: mode === 'DEMO' ? 'var(--demo-badge-bg)' : 'transparent',
                  color: mode === 'DEMO' ? 'var(--demo-badge-text)' : 'var(--text-muted)',
                }}
                title="DEMO 离线仿真模拟模式"
              >
                🟡 DEMO
              </button>
              <button
                data-testid="mode-dryrun-btn"
                onClick={() => handleSelectMode('DRY_RUN')}
                style={{
                  padding: '3px 8px',
                  borderRadius: '3px',
                  fontSize: '11px',
                  fontWeight: 600,
                  backgroundColor: mode === 'DRY_RUN' ? 'var(--dryrun-badge-bg)' : 'transparent',
                  color: mode === 'DRY_RUN' ? 'var(--dryrun-badge-text)' : 'var(--text-muted)',
                }}
                title="DRY RUN 实盘影子/无风险仿真测试模式"
              >
                🔵 DRY RUN
              </button>
              <button
                data-testid="mode-live-btn"
                onClick={() => handleSelectMode('LIVE')}
                style={{
                  padding: '3px 8px',
                  borderRadius: '3px',
                  fontSize: '11px',
                  fontWeight: 600,
                  backgroundColor: mode === 'LIVE' ? 'var(--live-badge-bg)' : 'transparent',
                  color: mode === 'LIVE' ? 'var(--live-badge-text)' : 'var(--text-muted)',
                }}
                title="LIVE 真实柜台实盘交易模式"
              >
                🔴 LIVE 实盘
              </button>
            </div>

            {/* Connection Status Pill */}
            <div
              data-testid="active-connection-pill"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '4px 8px',
                backgroundColor: 'var(--bg-input)',
                borderRadius: '4px',
                border: '1px solid var(--border)',
                fontSize: '12px',
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: activeConnection?.status === 'CONNECTED' ? 'var(--success)' : 'var(--text-muted)',
                }}
              />
              <span style={{ fontWeight: 500 }}>
                {activeConnection ? activeConnection.name : '未连接交易柜台'}
              </span>
              {activeConnection && (
                <span style={{ color: 'var(--text-muted)', fontSize: '10px' }}>
                  ({activeConnection.gateway_id.toUpperCase()})
                </span>
              )}
            </div>

            {/* 4-Channel Status Dots */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
              <span title="Transport: 连接健康" style={{ color: activeConnection?.status === 'CONNECTED' ? 'var(--success)' : 'var(--text-muted)' }}>
                ● 网络
              </span>
              <span title="Market: 行情已订阅" style={{ color: activeConnection?.status === 'CONNECTED' ? 'var(--success)' : 'var(--text-muted)' }}>
                ● 行情
              </span>
              <span title="Trading: 下单就绪" style={{ color: activeConnection?.status === 'CONNECTED' ? 'var(--success)' : 'var(--text-muted)' }}>
                ● 交易
              </span>
              <span title="Account: 资金已对账" style={{ color: activeConnection?.status === 'CONNECTED' ? 'var(--success)' : 'var(--text-muted)' }}>
                ● 账户
              </span>
            </div>
          </div>

          {/* Right: Risk Alerts, Clock & Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Clocks */}
            <div data-testid="clock-display" style={{ display: 'flex', gap: '8px', fontSize: '11px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
              <span>{currentTimeUtc}</span>
              <span style={{ color: 'var(--border)' }}>|</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{currentTimeBjt}</span>
            </div>

            {/* Mode Reset Button */}
            {mode === 'DEMO' && (
              <button
                data-testid="reset-demo-btn"
                onClick={() => {
                  if (confirm('确认重置 Demo 模拟数据（清空订单与持仓）？')) {
                    resetDemoData();
                  }
                }}
                style={{
                  padding: '4px 8px',
                  borderRadius: '4px',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border)',
                  fontSize: '11px',
                  color: 'var(--text-secondary)',
                }}
                title="清空模拟订单与交易历史"
              >
                🔄 重置 Demo
              </button>
            )}

            {mode === 'DRY_RUN' && (
              <button
                data-testid="reset-dryrun-btn"
                onClick={() => {
                  if (confirm('确认重置 Dry Run 仿真数据（清空订单与持仓）？')) {
                    resetDryRunData();
                  }
                }}
                style={{
                  padding: '4px 8px',
                  borderRadius: '4px',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border)',
                  fontSize: '11px',
                  color: 'var(--text-secondary)',
                }}
                title="清空 Dry Run 仿真订单与持仓"
              >
                🔄 重置 Dry Run
              </button>
            )}

            {/* Export Logs */}
            <button
              data-testid="export-audit-btn"
              onClick={() => exportAuditData('json')}
              style={{
                padding: '4px 8px',
                borderRadius: '4px',
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border)',
                fontSize: '11px',
                color: 'var(--text-secondary)',
              }}
              title="导出脱敏后的本地审计日志"
            >
              📥 导出审计
            </button>
          </div>
        </header>

        {/* Page Content Viewport */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
          {children}
        </main>
      </div>

      {/* Live Mode Confirmation Modal */}
      {showModeModal && (
        <div
          data-testid="live-confirm-modal"
          style={{
            position: 'fixed',
            inset: 0,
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
              border: '1px solid var(--danger)',
              borderRadius: '8px',
              padding: '24px',
              maxWidth: '440px',
              width: '90%',
            }}
          >
            <h3 style={{ color: 'var(--danger)', fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>
              ⚠️ 风险提示：切换到 LIVE 实盘交易模式
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '16px', lineHeight: 1.6 }}>
              当前已免注册直接解锁实盘功能。实盘模式下产生的所有委托将直接发往真实交易所柜台（涉及真实资金）。如果只想测试行情与策略，推荐使用 <strong>DRY RUN (实盘影子模式)</strong>。
            </p>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                请输入 <strong>CONFIRM_LIVE</strong> 以确认切换：
              </label>
              <input
                data-testid="live-confirm-input"
                type="text"
                value={liveConfirmText}
                onChange={(e) => setLiveConfirmText(e.target.value)}
                placeholder="CONFIRM_LIVE"
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                data-testid="live-confirm-cancel-btn"
                onClick={() => {
                  setShowModeModal(false);
                  setLiveConfirmText('');
                }}
                style={{
                  padding: '6px 12px',
                  borderRadius: '4px',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                }}
              >
                取消
              </button>
              <button
                data-testid="live-confirm-submit-btn"
                onClick={confirmLiveSwitch}
                style={{
                  padding: '6px 12px',
                  borderRadius: '4px',
                  backgroundColor: 'var(--danger)',
                  color: '#fff',
                  fontWeight: 600,
                }}
              >
                确认切换到实盘
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
