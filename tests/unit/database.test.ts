import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDatabasePort, seedDatabase } from '@quant/database';

describe('Database Package & Schema Tests', () => {
  let db: InMemoryDatabasePort;

  beforeEach(() => {
    db = new InMemoryDatabasePort();
  });

  it('seeds default product, features, and plans successfully', async () => {
    await seedDatabase(db, {
      adminEmail: 'admin@quant.local',
      adminPasswordHash: 'argon2_hashed_password',
    });

    const products = await db.products.findAll();
    expect(products.length).toBe(1);
    expect(products[0].code).toBe('QUANT_DESKTOP');

    const features = await db.features.findAll();
    expect(features.length).toBe(3);
    const featureCodes = features.map((f) => f.code);
    expect(featureCodes).toContain('FEATURE_BACKTEST');
    expect(featureCodes).toContain('FEATURE_DATA_DOWNLOAD');
    expect(featureCodes).toContain('FEATURE_LIVE_TRADING');

    const plans = await db.plans.findAll();
    expect(plans.length).toBe(3);

    const freePlan = plans.find((p) => p.code === 'FREE');
    expect(freePlan?.features.map((f) => f.code)).toEqual(['FEATURE_BACKTEST']);

    const proPlan = plans.find((p) => p.code === 'PRO');
    expect(proPlan?.features.map((f) => f.code).sort()).toEqual(
      ['FEATURE_BACKTEST', 'FEATURE_DATA_DOWNLOAD'].sort()
    );

    const entPlan = plans.find((p) => p.code === 'ENTERPRISE');
    expect(entPlan?.features.map((f) => f.code).sort()).toEqual(
      ['FEATURE_BACKTEST', 'FEATURE_DATA_DOWNLOAD', 'FEATURE_LIVE_TRADING'].sort()
    );

    const admin = await db.users.findByEmail('admin@quant.local');
    expect(admin).toBeDefined();
    expect(admin?.role).toBe('ADMIN');
  });

  it('enforces license key hash and prefix rather than raw keys', async () => {
    await seedDatabase(db);
    const product = (await db.products.findByCode('QUANT_DESKTOP'))!;
    const plan = (await db.plans.findByCode('PRO'))!;

    const license = await db.licenses.create({
      id: 'LIC_001',
      licenseKeyHash: 'hmac_sha256_hash_value',
      licenseKeyPrefix: 'QT-PRO',
      productId: product.id,
      planId: plan.id,
      status: 'ACTIVE',
      maxMachines: 2,
      expiresAt: new Date('2027-01-01T00:00:00.000Z'),
    });

    expect(license.licenseKeyHash).toBe('hmac_sha256_hash_value');
    expect((license as Record<string, unknown>).license_key).toBeUndefined();
    expect((license as Record<string, unknown>).raw_key).toBeUndefined();

    const loaded = await db.licenses.findById('LIC_001');
    expect(loaded?.product.code).toBe('QUANT_DESKTOP');
    expect(loaded?.plan.code).toBe('PRO');
    expect(loaded?.plan.features.length).toBe(2);
  });
});
