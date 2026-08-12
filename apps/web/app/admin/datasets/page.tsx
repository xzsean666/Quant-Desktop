'use client';

import React, { useState, useEffect } from 'react';

export default function AdminDatasetsPage() {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDataset, setSelectedDataset] = useState<any | null>(null);
  const [versions, setVersions] = useState<any[]>([]);

  // Create dataset form
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [exchange, setExchange] = useState('BINANCE');
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [timeframe, setTimeframe] = useState('1m');

  // Create version form
  const [versionNum, setVersionNum] = useState('v1.0.0');
  const [storageKey, setStorageKey] = useState('datasets/binance/btcusdt_1m_2026.parquet');
  const [sizeBytes, setSizeBytes] = useState(10485760);
  const [checksumSha256, setChecksumSha256] = useState('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  const [startTime, setStartTime] = useState('2026-01-01T00:00:00.000Z');
  const [endTime, setEndTime] = useState('2026-06-01T00:00:00.000Z');

  const fetchDatasets = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/admin/datasets');
      const data = await res.json();
      setDatasets(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectDataset = async (dataset: any) => {
    setSelectedDataset(dataset);
    try {
      const res = await fetch(`/api/v1/admin/datasets/${dataset.id}/versions`);
      const data = await res.json();
      setVersions(data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDatasets();
  }, []);

  const handleCreateDataset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/admin/datasets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          name,
          exchange,
          symbol,
          timeframe,
          storage_provider: 'S3',
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error?.message || 'Failed');
      }
      setCode('');
      setName('');
      fetchDatasets();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleCreateVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDataset) return;
    try {
      const res = await fetch(`/api/v1/admin/datasets/${selectedDataset.id}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: versionNum,
          storage_key: storageKey,
          size_bytes: Number(sizeBytes),
          checksum_sha256: checksumSha256,
          start_time: startTime,
          end_time: endTime,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error?.message || 'Failed');
      }
      selectDataset(selectedDataset);
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handlePublishVersion = async (versionId: string) => {
    if (!selectedDataset) return;
    try {
      const res = await fetch(`/api/v1/admin/datasets/${selectedDataset.id}/versions/${versionId}/publish`, {
        method: 'POST',
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error?.message || 'Failed');
      }
      selectDataset(selectedDataset);
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 600, marginBottom: '0.5rem' }}>Datasets & Versions</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
        Manage quantitative market datasets and immutable parquet release versions
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Datasets List */}
        <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', fontWeight: 600 }}>Datasets</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {datasets.map((d) => (
              <div
                key={d.id}
                onClick={() => selectDataset(d)}
                style={{
                  padding: '0.75rem',
                  backgroundColor: selectedDataset?.id === d.id ? 'var(--bg-surface-elevated)' : 'var(--bg-primary)',
                  border: '1px solid var(--border)',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{d.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {d.code} • {d.exchange}:{d.symbol} ({d.timeframe})
                  </div>
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--success)' }}>{d.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Add Dataset Form */}
        <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', fontWeight: 600 }}>Create New Dataset</h2>
          <form onSubmit={handleCreateDataset} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.2rem', color: 'var(--text-secondary)' }}>Code</label>
              <input type="text" placeholder="BINANCE_BTCUSDT_1M" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required style={{ width: '100%', padding: '0.5rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.2rem', color: 'var(--text-secondary)' }}>Name</label>
              <input type="text" placeholder="Bitcoin 1-Minute Kline" value={name} onChange={(e) => setName(e.target.value)} required style={{ width: '100%', padding: '0.5rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Exchange</label>
                <input type="text" value={exchange} onChange={(e) => setExchange(e.target.value)} required style={{ width: '100%', padding: '0.4rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Symbol</label>
                <input type="text" value={symbol} onChange={(e) => setSymbol(e.target.value)} required style={{ width: '100%', padding: '0.4rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Timeframe</label>
                <input type="text" value={timeframe} onChange={(e) => setTimeframe(e.target.value)} required style={{ width: '100%', padding: '0.4rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }} />
              </div>
            </div>
            <button type="submit" style={{ padding: '0.6rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 600, marginTop: '0.5rem' }}>
              Create Dataset
            </button>
          </form>
        </div>
      </div>

      {/* Selected Dataset Versions */}
      {selectedDataset && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
          <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.5rem' }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', fontWeight: 600 }}>
              Immutable Versions: {selectedDataset.name} ({selectedDataset.code})
            </h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-surface-elevated)' }}>
                  <th style={{ padding: '0.6rem' }}>Version</th>
                  <th style={{ padding: '0.6rem' }}>Storage Key</th>
                  <th style={{ padding: '0.6rem' }}>Status</th>
                  <th style={{ padding: '0.6rem' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {versions.map((v) => (
                  <tr key={v.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.6rem', fontWeight: 600 }}>{v.version}</td>
                    <td style={{ padding: '0.6rem', fontFamily: 'monospace', fontSize: '0.8rem' }}>{v.storageKey}</td>
                    <td style={{ padding: '0.6rem' }}>{v.status}</td>
                    <td style={{ padding: '0.6rem' }}>
                      {v.status === 'DRAFT' && (
                        <button
                          onClick={() => handlePublishVersion(v.id)}
                          style={{ padding: '0.2rem 0.5rem', backgroundColor: 'var(--success)', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '0.75rem' }}
                        >
                          Publish
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Version Form */}
          <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.5rem' }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', fontWeight: 600 }}>Add Dataset Version</h2>
            <form onSubmit={handleCreateVersion} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Version Tag</label>
                <input type="text" value={versionNum} onChange={(e) => setVersionNum(e.target.value)} required style={{ width: '100%', padding: '0.4rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>S3 Storage Key</label>
                <input type="text" value={storageKey} onChange={(e) => setStorageKey(e.target.value)} required style={{ width: '100%', padding: '0.4rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Checksum (SHA-256)</label>
                <input type="text" value={checksumSha256} onChange={(e) => setChecksumSha256(e.target.value)} required style={{ width: '100%', padding: '0.4rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff', fontFamily: 'monospace', fontSize: '0.75rem' }} />
              </div>
              <button type="submit" style={{ padding: '0.6rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 600 }}>
                Create Draft Version
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
