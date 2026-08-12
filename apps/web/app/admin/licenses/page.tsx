'use client';

import React, { useState, useEffect } from 'react';

interface LicenseItem {
  id: string;
  licenseKeyPrefix: string;
  status: string;
  maxMachines: number;
  expiresAt: string;
  product: { id: string; code: string; name: string };
  plan: { id: string; code: string; name: string; features: Array<{ code: string; name: string }> };
  machines: Array<{ id: string; name: string; platform: string; appVersion: string; lastSeenAt: string }>;
}

export default function AdminLicensesPage() {
  const [licenses, setLicenses] = useState<LicenseItem[]>([]);
  const [products, setProducts] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [plans, setPlans] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [maxMachines, setMaxMachines] = useState(1);
  const [expiresAt, setExpiresAt] = useState('2027-12-31T23:59:59.000Z');

  const fetchLicenses = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/admin/licenses');
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to load licenses');
      setLicenses(data.data || []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const fetchCatalog = async () => {
    try {
      const [prodRes, planRes] = await Promise.all([
        fetch('/api/v1/admin/products'),
        fetch('/api/v1/admin/plans'),
      ]);
      const prodData = await prodRes.json();
      const planData = await planRes.json();
      if (prodData.data) {
        setProducts(prodData.data);
        if (prodData.data.length > 0) setSelectedProductId(prodData.data[0].id);
      }
      if (planData.data) {
        setPlans(planData.data);
        if (planData.data.length > 0) setSelectedPlanId(planData.data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchLicenses();
    fetchCatalog();
  }, []);

  const handleCreateLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch('/api/v1/admin/licenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: selectedProductId,
          plan_id: selectedPlanId,
          max_machines: Number(maxMachines),
          expires_at: expiresAt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to create license');

      setCreatedKey(data.data.raw_license_key);
      setShowCreateModal(false);
      fetchLicenses();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleAction = async (licenseId: string, action: 'revoke' | 'suspend' | 'resume') => {
    if (action === 'revoke' && !confirm('Are you sure you want to permanently revoke this license?')) {
      return;
    }
    try {
      const res = await fetch(`/api/v1/admin/licenses/${licenseId}/${action}`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || `Failed to ${action} license`);
      fetchLicenses();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 600 }}>Licenses</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Manage client license keys, machine limits, and authorizations
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          style={{
            padding: '0.6rem 1.2rem',
            backgroundColor: 'var(--accent)',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 600,
            fontSize: '0.9rem',
          }}
        >
          + Issue License
        </button>
      </div>

      {error && (
        <div style={{ padding: '0.75rem', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid var(--danger)', borderRadius: '4px', color: 'var(--danger)', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {/* Raw Key Display Modal (One-time only!) */}
      {createdKey && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ backgroundColor: 'var(--bg-surface)', padding: '2rem', borderRadius: '8px', maxWidth: '500px', width: '90%', border: '1px solid var(--border)' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: 'var(--success)' }}>License Issued Successfully</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.2rem' }}>
              Please copy and provide this key to the user immediately. <strong>It will NEVER be shown again</strong> and is stored as a secure HMAC hash on the server.
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <input
                type="text"
                readOnly
                value={createdKey}
                style={{ flex: 1, padding: '0.75rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff', fontFamily: 'monospace', fontSize: '1rem', fontWeight: 600 }}
              />
              <button
                onClick={() => navigator.clipboard.writeText(createdKey)}
                style={{ padding: '0.75rem 1rem', backgroundColor: 'var(--bg-surface-elevated)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }}
              >
                Copy
              </button>
            </div>
            <button
              onClick={() => setCreatedKey(null)}
              style={{ width: '100%', padding: '0.6rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 600 }}
            >
              I have saved the key
            </button>
          </div>
        </div>
      )}

      {/* Create License Modal */}
      {showCreateModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ backgroundColor: 'var(--bg-surface)', padding: '2rem', borderRadius: '8px', maxWidth: '450px', width: '90%', border: '1px solid var(--border)' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Issue New License</h2>
            <form onSubmit={handleCreateLicense} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.4rem', color: 'var(--text-secondary)' }}>Product</label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.4rem', color: 'var(--text-secondary)' }}>Plan</label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }}
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.4rem', color: 'var(--text-secondary)' }}>Max Machines</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={maxMachines}
                  onChange={(e) => setMaxMachines(Number(e.target.value))}
                  style={{ width: '100%', padding: '0.6rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.4rem', color: 'var(--text-secondary)' }}>Expiration (UTC)</label>
                <input
                  type="text"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{ flex: 1, padding: '0.6rem', backgroundColor: 'transparent', border: '1px solid var(--border)', borderRadius: '4px', color: 'var(--text-secondary)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ flex: 1, padding: '0.6rem', backgroundColor: 'var(--accent)', border: 'none', borderRadius: '4px', color: '#fff', fontWeight: 600 }}
                >
                  Generate Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Licenses Table */}
      <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-surface-elevated)' }}>
              <th style={{ padding: '0.75rem 1rem' }}>Prefix</th>
              <th style={{ padding: '0.75rem 1rem' }}>Product</th>
              <th style={{ padding: '0.75rem 1rem' }}>Plan</th>
              <th style={{ padding: '0.75rem 1rem' }}>Status</th>
              <th style={{ padding: '0.75rem 1rem' }}>Machines</th>
              <th style={{ padding: '0.75rem 1rem' }}>Expires (UTC)</th>
              <th style={{ padding: '0.75rem 1rem' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading licenses...</td></tr>
            ) : licenses.length === 0 ? (
              <tr><td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>No licenses created yet.</td></tr>
            ) : (
              licenses.map((lic) => (
                <tr key={lic.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', fontWeight: 600 }}>{lic.licenseKeyPrefix}-...</td>
                  <td style={{ padding: '0.75rem 1rem' }}>{lic.product?.name || lic.product?.code}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>{lic.plan?.name || lic.plan?.code}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span style={{
                      padding: '0.2rem 0.5rem',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: lic.status === 'ACTIVE' ? 'rgba(16,185,129,0.1)' : lic.status === 'REVOKED' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)',
                      color: lic.status === 'ACTIVE' ? 'var(--success)' : lic.status === 'REVOKED' ? 'var(--danger)' : 'var(--warning)',
                    }}>
                      {lic.status}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>{lic.machines?.length || 0} / {lic.maxMachines}</td>
                  <td style={{ padding: '0.75rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {new Date(lic.expiresAt).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '0.75rem 1rem', display: 'flex', gap: '0.4rem' }}>
                    {lic.status === 'ACTIVE' && (
                      <button
                        onClick={() => handleAction(lic.id, 'suspend')}
                        style={{ padding: '0.2rem 0.5rem', backgroundColor: 'transparent', border: '1px solid var(--warning)', color: 'var(--warning)', borderRadius: '4px', fontSize: '0.75rem' }}
                      >
                        Suspend
                      </button>
                    )}
                    {lic.status === 'SUSPENDED' && (
                      <button
                        onClick={() => handleAction(lic.id, 'resume')}
                        style={{ padding: '0.2rem 0.5rem', backgroundColor: 'transparent', border: '1px solid var(--success)', color: 'var(--success)', borderRadius: '4px', fontSize: '0.75rem' }}
                      >
                        Resume
                      </button>
                    )}
                    {lic.status !== 'REVOKED' && (
                      <button
                        onClick={() => handleAction(lic.id, 'revoke')}
                        style={{ padding: '0.2rem 0.5rem', backgroundColor: 'transparent', border: '1px solid var(--danger)', color: 'var(--danger)', borderRadius: '4px', fontSize: '0.75rem' }}
                      >
                        Revoke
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
  );
}
