'use client';

import React, { useState, useEffect } from 'react';

export default function AdminCatalogPage() {
  const [activeTab, setActiveTab] = useState<'products' | 'plans' | 'features'>('plans');
  const [products, setProducts] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [features, setFeatures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New item form states
  const [newProdCode, setNewProdCode] = useState('');
  const [newProdName, setNewProdName] = useState('');

  const [newFeatCode, setNewFeatCode] = useState('');
  const [newFeatName, setNewFeatName] = useState('');

  const [newPlanCode, setNewPlanCode] = useState('');
  const [newPlanName, setNewPlanName] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);

  const fetchCatalog = async () => {
    try {
      setLoading(true);
      const [prodRes, planRes, featRes] = await Promise.all([
        fetch('/api/v1/admin/products'),
        fetch('/api/v1/admin/plans'),
        fetch('/api/v1/admin/features'),
      ]);
      const prodData = await prodRes.json();
      const planData = await planRes.json();
      const featData = await featRes.json();

      setProducts(prodData.data || []);
      setPlans(planData.data || []);
      setFeatures(featData.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: newProdCode, name: newProdName }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error?.message || 'Failed');
      }
      setNewProdCode('');
      setNewProdName('');
      fetchCatalog();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleCreateFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/admin/features', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: newFeatCode, name: newFeatName }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error?.message || 'Failed');
      }
      setNewFeatCode('');
      setNewFeatName('');
      fetchCatalog();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/admin/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newPlanCode,
          name: newPlanName,
          feature_codes: selectedFeatures,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error?.message || 'Failed');
      }
      setNewPlanCode('');
      setNewPlanName('');
      setSelectedFeatures([]);
      fetchCatalog();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 600, marginBottom: '0.5rem' }}>Product Catalog</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
        Manage software products, subscription tiers, and entitled features
      </p>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border)', marginBottom: '1.5rem' }}>
        {(['plans', 'features', 'products'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '0.6rem 1.2rem',
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
              color: activeTab === tab ? '#fff' : 'var(--text-secondary)',
              fontWeight: activeTab === tab ? 600 : 400,
              textTransform: 'capitalize',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'plans' && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
          <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-surface-elevated)' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Code</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Name</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Features</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{p.code}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{p.name}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                        {p.features?.map((f: any) => (
                          <span key={f.code} style={{ padding: '0.15rem 0.4rem', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: '4px', fontSize: '0.75rem' }}>
                            {f.code}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Plan Form */}
          <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.5rem' }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', fontWeight: 600 }}>Create New Plan</h2>
            <form onSubmit={handleCreatePlan} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>Plan Code</label>
                <input
                  type="text"
                  placeholder="e.g. VIP"
                  value={newPlanCode}
                  onChange={(e) => setNewPlanCode(e.target.value.toUpperCase())}
                  required
                  style={{ width: '100%', padding: '0.5rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>Plan Name</label>
                <input
                  type="text"
                  placeholder="e.g. VIP Trader Tier"
                  value={newPlanName}
                  onChange={(e) => setNewPlanName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '0.5rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>Included Features</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '150px', overflowY: 'auto' }}>
                  {features.map((f) => (
                    <label key={f.code} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
                      <input
                        type="checkbox"
                        checked={selectedFeatures.includes(f.code)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedFeatures([...selectedFeatures, f.code]);
                          else setSelectedFeatures(selectedFeatures.filter((c) => c !== f.code));
                        }}
                      />
                      {f.name} ({f.code})
                    </label>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                style={{ padding: '0.6rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 600, marginTop: '0.5rem' }}
              >
                Create Plan
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'features' && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
          <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-surface-elevated)' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Code</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Name</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {features.map((f) => (
                  <tr key={f.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{f.code}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{f.name}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{f.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.5rem' }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', fontWeight: 600 }}>Create New Feature</h2>
            <form onSubmit={handleCreateFeature} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>Feature Code</label>
                <input
                  type="text"
                  placeholder="e.g. FEATURE_AI_OPTIMIZER"
                  value={newFeatCode}
                  onChange={(e) => setNewFeatCode(e.target.value.toUpperCase())}
                  required
                  style={{ width: '100%', padding: '0.5rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>Feature Name</label>
                <input
                  type="text"
                  placeholder="e.g. AI Strategy Optimizer"
                  value={newFeatName}
                  onChange={(e) => setNewFeatName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '0.5rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }}
                />
              </div>
              <button
                type="submit"
                style={{ padding: '0.6rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 600, marginTop: '0.5rem' }}
              >
                Create Feature
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'products' && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
          <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-surface-elevated)' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Code</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Name</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{p.code}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{p.name}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.5rem' }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', fontWeight: 600 }}>Create New Product</h2>
            <form onSubmit={handleCreateProduct} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>Product Code</label>
                <input
                  type="text"
                  placeholder="e.g. QUANT_MOBILE"
                  value={newProdCode}
                  onChange={(e) => setNewProdCode(e.target.value.toUpperCase())}
                  required
                  style={{ width: '100%', padding: '0.5rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>Product Name</label>
                <input
                  type="text"
                  placeholder="e.g. Quant Mobile App"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '0.5rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: '#fff' }}
                />
              </div>
              <button
                type="submit"
                style={{ padding: '0.6rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 600, marginTop: '0.5rem' }}
              >
                Create Product
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
