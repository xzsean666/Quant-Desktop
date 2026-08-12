import type { DatabasePort } from './ports';

export interface SeedOptions {
  adminEmail?: string;
  adminPasswordHash?: string;
}

export async function seedDatabase(db: DatabasePort, options?: SeedOptions): Promise<void> {
  // 1. Seed Product
  let product = await db.products.findByCode('QUANT_DESKTOP');
  if (!product) {
    product = await db.products.create({
      id: 'PRD_QUANT_DESKTOP',
      code: 'QUANT_DESKTOP',
      name: 'Quant Desktop',
      status: 'ACTIVE',
    });
  }

  // 2. Seed Features
  const featuresToSeed = [
    { id: 'FTR_BACKTEST', code: 'FEATURE_BACKTEST', name: 'Backtesting Engine' },
    { id: 'FTR_DATA_DOWNLOAD', code: 'FEATURE_DATA_DOWNLOAD', name: 'Dataset Download' },
    { id: 'FTR_LIVE_TRADING', code: 'FEATURE_LIVE_TRADING', name: 'Live Trading Execution' },
  ];

  const featureMap = new Map<string, string>(); // code -> id
  for (const f of featuresToSeed) {
    let existing = await db.features.findByCode(f.code);
    if (!existing) {
      existing = await db.features.create({
        id: f.id,
        code: f.code,
        name: f.name,
        status: 'ACTIVE',
      });
    }
    featureMap.set(f.code, existing.id);
  }

  // 3. Seed Plans
  const plansToSeed = [
    {
      id: 'PLN_FREE',
      code: 'FREE',
      name: 'Free Community Plan',
      features: ['FEATURE_BACKTEST'],
    },
    {
      id: 'PLN_PRO',
      code: 'PRO',
      name: 'Professional Plan',
      features: ['FEATURE_BACKTEST', 'FEATURE_DATA_DOWNLOAD'],
    },
    {
      id: 'PLN_ENTERPRISE',
      code: 'ENTERPRISE',
      name: 'Enterprise Plan',
      features: ['FEATURE_BACKTEST', 'FEATURE_DATA_DOWNLOAD', 'FEATURE_LIVE_TRADING'],
    },
  ];

  for (const p of plansToSeed) {
    const existing = await db.plans.findByCode(p.code);
    const featureIds = p.features.map((code) => featureMap.get(code)!).filter(Boolean);
    if (!existing) {
      await db.plans.create(
        {
          id: p.id,
          code: p.code,
          name: p.name,
          status: 'ACTIVE',
        },
        featureIds
      );
    } else {
      await db.plans.update(existing.id, { name: p.name }, featureIds);
    }
  }

  // 4. Seed Admin user if provided
  if (options?.adminEmail && options?.adminPasswordHash) {
    const existingUser = await db.users.findByEmail(options.adminEmail);
    if (!existingUser) {
      await db.users.create({
        id: 'USR_ADMIN_DEFAULT',
        email: options.adminEmail,
        passwordHash: options.adminPasswordHash,
        role: 'ADMIN',
        status: 'ACTIVE',
      });
    }
  }
}
