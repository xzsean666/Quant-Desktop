'use client';

import React, { useState, useEffect } from 'react';

export default function AdminSoftwareReleasesPage() {
  const [releases, setReleases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [version, setVersion] = useState('1.0.0');
  const [platform, setPlatform] = useState('linux');
  const [architecture, setArchitecture] = useState('x64');
  const [downloadUrl, setDownloadUrl] = useState('https://downloads.quant.local/releases/quant-desktop-1.0.0.AppImage');
  const [sha256, setSha256] = useState('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  const [mandatory, setMandatory] = useState(false);

  const fetchReleases = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/admin/software/releases');
      const data = await res.json();
      setReleases(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReleases();
  }, []);

  const handleCreateRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/admin/software/releases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version,
          platform,
          architecture,
          download_url: downloadUrl,
          sha256,
          mandatory,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error?.message || 'Failed to create release');
      }
      fetchReleases();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 600, marginBottom: '0.5rem' }}>Software Releases</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
        Publish and manage binary updates for the Quant Desktop client
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-surface-elevated)' }}>
                <th style={{ padding: '0.75rem 1rem' }}>Version</th>
                <th style={{ padding: '0.75rem 1rem' }}>Platform</th>
                <th style={{ padding: '0.75rem 1rem' }}>Arch</th>
                <th style={{ padding: '0.75rem 1rem' }}>Mandatory</th>
                <th style={{ padding: '0.75rem 1rem' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading releases...</td></tr>
              ) : releases.length === 0 ? (
                <tr><td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>No software releases published yet.</td></tr>
              ) : (
                releases.map((rel) => (
                  <tr key={rel.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{rel.version}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{rel.platform}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{rel.architecture}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{rel.mandatory ? 'Yes' : 'No'}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{rel.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Add Release Form */}
        <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', fontWeight: 600 }}>Publish Software Release</h2>
          <form onSubmit={handleCreateRelease} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Version</label>
              <input type="text" value={version} onChange={(e) => setVersion(e.target.value)} required style={{ width: '100%', padding: '0.4rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Platform</label>
                <input type="text" value={platform} onChange={(e) => setPlatform(e.target.value)} required style={{ width: '100%', padding: '0.4rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Architecture</label>
                <input type="text" value={architecture} onChange={(e) => setArchitecture(e.target.value)} required style={{ width: '100%', padding: '0.4rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }} />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Download URL</label>
              <input type="url" value={downloadUrl} onChange={(e) => setDownloadUrl(e.target.value)} required style={{ width: '100%', padding: '0.4rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Checksum (SHA-256)</label>
              <input type="text" value={sha256} onChange={(e) => setSha256(e.target.value)} required style={{ width: '100%', padding: '0.4rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff', fontFamily: 'monospace', fontSize: '0.75rem' }} />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
              <input type="checkbox" checked={mandatory} onChange={(e) => setMandatory(e.target.checked)} />
              Mandatory Upgrade
            </label>
            <button type="submit" style={{ padding: '0.6rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 600, marginTop: '0.5rem' }}>
              Publish Release
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
