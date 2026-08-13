'use client';

import React, { useState } from 'react';
import { useDesktop } from '../../lib/desktop-store';
import {
  GatewayManifest,
  GatewayFieldDefinition,
  TestConnectionUseCase,
  CapabilityProbeResult,
  SessionMode,
  listAllExchangeSpecs,
  ExchangeSpec,
} from '@quant/trading';

export default function ConnectionsPage() {
  const {
    connections,
    manifests,
    activeConnection,
    createConnection,
    setActiveConnectionId,
    deleteConnectionId,
    mode,
  } = useDesktop();

  const [activeTab, setActiveTab] = useState<'connections' | 'exchanges'>('connections');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [selectedGatewayId, setSelectedGatewayId] = useState<string>('ctp');
  const [connName, setConnName] = useState<string>('SimNow CTP 期货');
  const [connMode, setConnMode] = useState<SessionMode>('DEMO');
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [probeResult, setProbeResult] = useState<CapabilityProbeResult | null>(null);
  const [isProbing, setIsProbing] = useState<boolean>(false);
  const [selectedExchangeCode, setSelectedExchangeCode] = useState<string>('CFFEX');

  const selectedManifest = manifests.find((m) => m.id === selectedGatewayId) ?? manifests[0];
  const allExchanges = listAllExchangeSpecs();
  const currentExchangeSpec = allExchanges.find((e) => e.code === selectedExchangeCode) ?? allExchanges[0];

  const handleFieldChange = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleApplyPreset = (presetConfig: Record<string, unknown>) => {
    const stringifiedConfig: Record<string, string> = {};
    Object.entries(presetConfig).forEach(([k, v]) => {
      stringifiedConfig[k] = String(v);
    });
    setFormData((prev) => ({ ...prev, ...stringifiedConfig }));
  };

  const handleTestProbe = async () => {
    try {
      setIsProbing(true);
      const testUseCase = new TestConnectionUseCase();
      const result = await testUseCase.execute({
        manifest: selectedManifest,
        config: formData,
        secrets: formData,
      });
      setProbeResult(result);
    } catch (err: any) {
      alert(`测试探测失败: ${err.message}`);
    } finally {
      setIsProbing(false);
    }
  };

  const handleSaveConnection = async (activateImmediately: boolean = false) => {
    if (!connName.trim()) {
      alert('请输入连接名称');
      return;
    }

    if (connMode === 'LIVE' && activateImmediately) {
      const conf = confirm(`【实盘风险提示】确认启用实盘连接 "${connName}"？`);
      if (!conf) return;
    }

    try {
      const conn = await createConnection({
        name: connName,
        gateway_id: selectedGatewayId,
        mode: connMode,
        config: formData,
        secrets: formData,
      });

      if (activateImmediately) {
        await setActiveConnectionId(conn.id);
      }

      setShowAddModal(false);
      setFormData({});
      setProbeResult(null);
    } catch (err: any) {
      alert(`保存连接失败: ${err.message}`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header & Tabs */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: 600 }}>交易柜台与连接管理 (交易所配置中心)</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
            覆盖 CTP/XTP/TORA/IB 等全部主流网关及国内期货、期权、A股与海外全交易所交易规则
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <div style={{ display: 'flex', backgroundColor: 'var(--bg-surface)', padding: '2px', borderRadius: '4px', border: '1px solid var(--border)' }}>
            <button
              onClick={() => setActiveTab('connections')}
              style={{
                padding: '5px 12px',
                fontSize: '12px',
                borderRadius: '3px',
                backgroundColor: activeTab === 'connections' ? 'var(--accent)' : 'transparent',
                color: activeTab === 'connections' ? '#fff' : 'var(--text-secondary)',
                fontWeight: activeTab === 'connections' ? 600 : 400,
              }}
            >
              柜台连接 ({connections.length})
            </button>
            <button
              onClick={() => setActiveTab('exchanges')}
              style={{
                padding: '5px 12px',
                fontSize: '12px',
                borderRadius: '3px',
                backgroundColor: activeTab === 'exchanges' ? 'var(--accent)' : 'transparent',
                color: activeTab === 'exchanges' ? '#fff' : 'var(--text-secondary)',
                fontWeight: activeTab === 'exchanges' ? 600 : 400,
              }}
            >
              交易所配置矩阵 ({allExchanges.length})
            </button>
          </div>

          {activeTab === 'connections' && (
            <button
              data-testid="create-connection-btn"
              onClick={() => setShowAddModal(true)}
              style={{
                padding: '6px 14px',
                backgroundColor: 'var(--accent)',
                color: '#fff',
                borderRadius: '4px',
                fontWeight: 500,
                fontSize: '12px',
              }}
            >
              + 新建交易连接
            </button>
          )}
        </div>
      </div>

      {activeTab === 'connections' && (
        <>
          {/* Connections List Grid */}
          <div data-testid="connections-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '14px' }}>
            {connections.map((conn) => {
              const isActive = conn.id === activeConnection?.id;
              const manifest = manifests.find((m) => m.id === conn.gateway_id);

              return (
                <div
                  key={conn.id}
                  data-testid={`connection-card-${conn.id}`}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderRadius: '6px',
                    border: isActive ? '2px solid var(--accent)' : '1px solid var(--border)',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 600, fontSize: '14px' }}>{conn.name}</span>
                        {isActive && (
                          <span data-testid="active-badge" style={{ fontSize: '10px', padding: '1px 6px', borderRadius: '3px', backgroundColor: 'var(--accent-light)', color: 'var(--accent)', fontWeight: 600 }}>
                            当前活动
                          </span>
                        )}
                      </div>
                      <span
                        style={{
                          fontSize: '10px',
                          padding: '1px 6px',
                          borderRadius: '3px',
                          backgroundColor:
                            conn.mode === 'DEMO'
                              ? 'var(--demo-badge-bg)'
                              : conn.mode === 'DRY_RUN'
                              ? 'var(--dryrun-badge-bg)'
                              : 'var(--live-badge-bg)',
                          color:
                            conn.mode === 'DEMO'
                              ? 'var(--demo-badge-text)'
                              : conn.mode === 'DRY_RUN'
                              ? 'var(--dryrun-badge-text)'
                              : 'var(--live-badge-text)',
                          fontWeight: 700,
                        }}
                      >
                        {conn.mode}
                      </span>
                    </div>

                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <div>Gateway 接口: <strong style={{ color: 'var(--text-primary)', textTransform: 'uppercase' }}>{manifest?.displayName ?? conn.gateway_id}</strong></div>
                      <div>支持市场: <span style={{ color: 'var(--accent)', fontSize: '11px' }}>{manifest?.markets.join(', ') ?? 'N/A'}</span></div>
                      <div>连接状态: <strong style={{ color: conn.status === 'CONNECTED' ? 'var(--success)' : 'var(--text-secondary)' }}>{conn.status}</strong></div>
                      <div>凭据保护: <span style={{ color: 'var(--success)' }}>本机加密安全存储 ({conn.secret_keys.length} 项)</span></div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
                    {!isActive ? (
                      <button
                        data-testid="set-active-conn-btn"
                        onClick={() => setActiveConnectionId(conn.id)}
                        style={{
                          flex: 1,
                          padding: '6px',
                          borderRadius: '4px',
                          backgroundColor: 'var(--accent)',
                          color: '#fff',
                          fontSize: '11px',
                          fontWeight: 600,
                        }}
                      >
                        设为活动连接
                      </button>
                    ) : (
                      <button
                        disabled
                        style={{
                          flex: 1,
                          padding: '6px',
                          borderRadius: '4px',
                          backgroundColor: 'var(--bg-surface-elevated)',
                          color: 'var(--text-muted)',
                          fontSize: '11px',
                        }}
                      >
                        已启用
                      </button>
                    )}
                    <button
                      data-testid="delete-conn-btn"
                      onClick={() => {
                        if (confirm(`确认删除连接 "${conn.name}" 及其本机凭据？`)) {
                          deleteConnectionId(conn.id);
                        }
                      }}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '4px',
                        backgroundColor: 'var(--danger-bg)',
                        color: 'var(--danger)',
                        fontSize: '11px',
                      }}
                    >
                      删除
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {activeTab === 'exchanges' && (
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '16px' }}>
          {/* Left Exchange Selector */}
          <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>全球与国内交易所清单</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }}>
              {allExchanges.map((ex) => (
                <button
                  key={ex.code}
                  onClick={() => setSelectedExchangeCode(ex.code)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    padding: '8px 10px',
                    borderRadius: '4px',
                    backgroundColor: selectedExchangeCode === ex.code ? 'var(--accent)' : 'var(--bg-surface-elevated)',
                    color: selectedExchangeCode === ex.code ? '#fff' : 'var(--text-primary)',
                    border: '1px solid var(--border)',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: '12px' }}>{ex.code}</span>
                    <span style={{ fontSize: '10px', opacity: 0.8 }}>{ex.country}</span>
                  </div>
                  <span style={{ fontSize: '11px', opacity: 0.85 }}>{ex.nameCn}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Right Exchange Specification Detail Card */}
          <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '6px', border: '1px solid var(--border)', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: 700 }}>{currentExchangeSpec.nameCn} ({currentExchangeSpec.code})</h2>
                  <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '4px', backgroundColor: 'var(--bg-surface-elevated)', border: '1px solid var(--border)' }}>
                    {currentExchangeSpec.nameEn}
                  </span>
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '4px' }}>
                  {currentExchangeSpec.description}
                </p>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 600, padding: '4px 10px', borderRadius: '4px', backgroundColor: 'var(--accent-light)', color: 'var(--accent)' }}>
                结算制度: {currentExchangeSpec.settlementRule}
              </span>
            </div>

            {/* Quick Spec Matrix */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', fontSize: '12px' }}>
              <div style={{ padding: '10px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>平仓报单机制</span>
                <strong style={{ color: currentExchangeSpec.offsetRule === 'SPLIT_TODAY_YEST' ? 'var(--warning)' : 'var(--text-primary)' }}>
                  {currentExchangeSpec.offsetRule === 'SPLIT_TODAY_YEST' ? '严格区分平今/平昨 (SHFE/INE 必须)' : currentExchangeSpec.offsetRule === 'GENERIC_CLOSE' ? '通用平仓 (不区分平今平昨)' : '现货直接买卖 (无需平仓)'}
                </strong>
              </div>
              <div style={{ padding: '10px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>价格限制与熔断规则</span>
                <strong>{currentExchangeSpec.priceLimitDescription}</strong>
              </div>
              <div style={{ padding: '10px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>支持委托类型</span>
                <strong style={{ fontFamily: 'var(--font-mono)' }}>{currentExchangeSpec.orderTypesSupported.join(', ')}</strong>
              </div>
              <div style={{ padding: '10px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>时区与结算币种</span>
                <strong>{currentExchangeSpec.timezone} | {currentExchangeSpec.currency}</strong>
              </div>
            </div>

            {/* Trading Sessions */}
            <div>
              <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>交易时段表 (Trading Sessions)</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px' }}>
                {currentExchangeSpec.tradingSessions.map((ts, idx) => (
                  <div key={idx} style={{ padding: '8px 10px', backgroundColor: 'var(--bg-input)', borderRadius: '4px', border: '1px solid var(--border)', fontSize: '12px' }}>
                    <span style={{ fontWeight: 600 }}>{ts.name}</span>
                    <div style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                      {ts.start} - {ts.end}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Rules Highlights */}
            <div>
              <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>交易所核心规则要点</h3>
              <ul style={{ paddingLeft: '18px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {currentExchangeSpec.rulesHighlights.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>

            {/* Typical Instruments */}
            <div>
              <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>代表性合约标的参数</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '6px 8px' }}>标的代码</th>
                    <th style={{ padding: '6px 8px' }}>合约名称</th>
                    <th style={{ padding: '6px 8px' }}>合约乘数</th>
                    <th style={{ padding: '6px 8px' }}>最小跳动</th>
                    <th style={{ padding: '6px 8px' }}>单笔最小/最大</th>
                  </tr>
                </thead>
                <tbody>
                  {currentExchangeSpec.typicalInstruments.map((inst) => (
                    <tr key={inst.symbol} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '6px 8px', fontWeight: 600 }}>{inst.symbol}</td>
                      <td style={{ padding: '6px 8px' }}>{inst.name}</td>
                      <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{inst.multiplier} {inst.currency}</td>
                      <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{inst.price_tick}</td>
                      <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>{inst.min_volume} / {inst.max_volume}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add Connection Modal */}
      {showAddModal && (
        <div
          data-testid="add-connection-modal"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            data-testid="connection-form-modal"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '20px',
              maxWidth: '600px',
              width: '92%',
              maxHeight: '90vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 600 }}>新建交易柜台连接</h2>
              <button data-testid="modal-close-btn" onClick={() => setShowAddModal(false)} style={{ color: 'var(--text-muted)', fontSize: '18px' }}>✕</button>
            </div>

            {/* Gateway Selection */}
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>选择柜台类型 (Gateway)</label>
              <select
                data-testid="gateway-select"
                value={selectedGatewayId}
                onChange={(e) => {
                  const newGatewayId = e.target.value;
                  setSelectedGatewayId(newGatewayId);
                  const manifest = manifests.find((m) => m.id === newGatewayId);
                  if (manifest?.presets && manifest.presets.length > 0) {
                    const preset = manifest.presets[0];
                    handleApplyPreset(preset.config);
                    setConnName(preset.name);
                  } else {
                    setFormData({});
                    setConnName(manifest ? `${manifest.displayName} 连接` : '新建连接');
                  }
                  setProbeResult(null);
                }}
                style={{ width: '100%' }}
              >
                {manifests.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName} ({m.category.toUpperCase()}) - 覆盖市场: {m.markets.join(', ')}
                  </option>
                ))}
              </select>
            </div>

            {/* Presets (if available) */}
            {selectedManifest.presets && selectedManifest.presets.length > 0 && (
              <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>⚡ 快速加载测试预设环境</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {selectedManifest.presets.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyPreset(preset.config)}
                      style={{
                        padding: '4px 8px',
                        borderRadius: '3px',
                        backgroundColor: 'var(--accent)',
                        color: '#fff',
                        fontSize: '11px',
                        border: 'none',
                      }}
                      title={preset.description}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Connection Name & Mode */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '8px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>连接标识名称</label>
                <input
                  data-testid="conn-name-input"
                  type="text"
                  value={connName}
                  onChange={(e) => setConnName(e.target.value)}
                  placeholder="例如: SimNow 实盘测试"
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>运行模式</label>
                <select
                  data-testid="conn-mode-select"
                  value={connMode}
                  onChange={(e) => setConnMode(e.target.value as SessionMode)}
                  style={{ width: '100%' }}
                >
                  <option value="DEMO">DEMO 模拟</option>
                  <option value="DRY_RUN">DRY_RUN 仿真影子</option>
                  <option value="LIVE">LIVE 实盘</option>
                </select>
              </div>
            </div>

            {/* Manifest-driven Dynamic Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: 'var(--bg-input)', padding: '12px', borderRadius: '4px', border: '1px solid var(--border)' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>柜台连接参数 ({selectedManifest.packageName})</span>
              {selectedManifest.fields.map((field: GatewayFieldDefinition) => (
                <div key={field.key}>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>
                    {field.label} {field.required && <span style={{ color: 'var(--danger)' }}>*</span>}
                    {field.secret && <span style={{ color: 'var(--warning)', fontSize: '10px', marginLeft: '6px' }}>[加密敏感字段]</span>}
                  </label>
                  <input
                    data-testid={`field-input-${field.key}`}
                    type={field.kind === 'password' ? 'password' : 'text'}
                    placeholder={field.placeholder ?? `请输入 ${field.label}`}
                    value={formData[field.key] ?? ''}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>
              ))}
            </div>

            {/* 4-Channel Probe Results */}
            {probeResult && (
              <div data-testid="probe-result-card" style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '12px', borderRadius: '4px', border: '1px solid var(--border)', fontSize: '12px' }}>
                <div style={{ fontWeight: 600, color: 'var(--success)', marginBottom: '6px' }}>
                  ✓ 探测成功 (总延迟: {probeResult.latency_ms}ms)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', textAlign: 'center', fontSize: '11px' }}>
                  <div style={{ padding: '4px', backgroundColor: 'var(--bg-primary)', borderRadius: '3px' }}>
                    <div>网络: {probeResult.channels.transport.state}</div>
                    <div style={{ color: 'var(--text-muted)' }}>{probeResult.channels.transport.latency_ms}ms</div>
                  </div>
                  <div style={{ padding: '4px', backgroundColor: 'var(--bg-primary)', borderRadius: '3px' }}>
                    <div>行情: {probeResult.channels.market_data.state}</div>
                    <div style={{ color: 'var(--text-muted)' }}>{probeResult.channels.market_data.latency_ms}ms</div>
                  </div>
                  <div style={{ padding: '4px', backgroundColor: 'var(--bg-primary)', borderRadius: '3px' }}>
                    <div>交易: {probeResult.channels.trading.state}</div>
                    <div style={{ color: 'var(--text-muted)' }}>{probeResult.channels.trading.latency_ms}ms</div>
                  </div>
                  <div style={{ padding: '4px', backgroundColor: 'var(--bg-primary)', borderRadius: '3px' }}>
                    <div>账户: {probeResult.channels.account.state}</div>
                    <div style={{ color: 'var(--text-muted)' }}>{probeResult.channels.account.latency_ms}ms</div>
                  </div>
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
              <button
                data-testid="test-probe-btn"
                type="button"
                onClick={handleTestProbe}
                disabled={isProbing}
                style={{
                  padding: '6px 12px',
                  borderRadius: '4px',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border)',
                  fontSize: '12px',
                  color: 'var(--accent)',
                  fontWeight: 600,
                }}
              >
                {isProbing ? '探测中...' : '🔍 测试连接与能力探测'}
              </button>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  data-testid="save-draft-btn"
                  type="button"
                  onClick={() => handleSaveConnection(false)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    backgroundColor: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border)',
                    fontSize: '12px',
                  }}
                >
                  保存草稿
                </button>
                <button
                  data-testid="save-activate-btn"
                  type="button"
                  onClick={() => handleSaveConnection(true)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '4px',
                    backgroundColor: 'var(--accent)',
                    color: '#fff',
                    fontWeight: 600,
                    fontSize: '12px',
                  }}
                >
                  保存并立即启用
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
