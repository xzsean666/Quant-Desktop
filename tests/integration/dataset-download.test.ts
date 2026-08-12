import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDatabasePort, seedDatabase } from '@quant/database';
import { InMemoryStoragePort } from '@quant/storage';
import { FixedClock, AppError, ErrorCodes } from '@quant/shared';
import { generateEd25519KeyPair } from '@quant/license';
import { createLicense, activateLicense } from '../../apps/web/lib/application/license';
import {
  createDataset,
  createDatasetVersion,
  publishDatasetVersion,
} from '../../apps/web/lib/application/dataset';
import { authorizeDownload } from '../../apps/web/lib/application/download';

describe('Integration: Dataset & Download Authorization', () => {
  let db: InMemoryDatabasePort;
  let storage: InMemoryStoragePort;
  let clock: FixedClock;
  let keyPair: ReturnType<typeof generateEd25519KeyPair>;

  const pepper = 'pepper-secret-32-characters-minimum!';
  const machineSecret = 'machine-secret-32-chars-minimum-len!';

  beforeEach(async () => {
    db = new InMemoryDatabasePort();
    storage = new InMemoryStoragePort();
    clock = new FixedClock('2026-08-11T12:00:00.000Z');
    keyPair = generateEd25519KeyPair();

    await seedDatabase(db);
  });

  it('handles dataset version publishing and download authorization with feature checks and audit logs', async () => {
    const product = (await db.products.findByCode('QUANT_DESKTOP'))!;
    const proPlan = (await db.plans.findByCode('PRO'))!; // Includes FEATURE_DATA_DOWNLOAD
    const freePlan = (await db.plans.findByCode('FREE'))!; // Does NOT include FEATURE_DATA_DOWNLOAD

    // 1. Create PRO and FREE licenses
    const proLic = await createLicense(
      db,
      {
        product_id: product.id,
        plan_id: proPlan.id,
        max_machines: 1,
        expires_at: '2027-01-01T00:00:00.000Z',
      },
      pepper
    );

    const freeLic = await createLicense(
      db,
      {
        product_id: product.id,
        plan_id: freePlan.id,
        max_machines: 1,
        expires_at: '2027-01-01T00:00:00.000Z',
      },
      pepper
    );

    // Activate machines
    const config = {
      licenseKeyPepper: pepper,
      machineHashSecret: machineSecret,
      signingPrivateKey: keyPair.privateKeyPem,
      signingKeyId: 'test-key',
    };

    const proAct = await activateLicense(
      db,
      {
        license_key: proLic.raw_license_key,
        machine_fingerprint: 'fp-pro-machine',
        machine_name: 'Pro Rig',
        platform: 'linux',
        app_version: '1.0.0',
      },
      config,
      clock
    );

    const freeAct = await activateLicense(
      db,
      {
        license_key: freeLic.raw_license_key,
        machine_fingerprint: 'fp-free-machine',
        machine_name: 'Free Rig',
        platform: 'linux',
        app_version: '1.0.0',
      },
      config,
      clock
    );

    // 2. Admin creates Dataset and Draft Version
    const dataset = await createDataset(db, {
      code: 'BINANCE_BTCUSDT_1M',
      name: 'BTCUSDT 1-Minute Kline',
      exchange: 'BINANCE',
      symbol: 'BTCUSDT',
      timeframe: '1m',
      storage_provider: 'S3',
    });

    const draftVersion = await createDatasetVersion(db, dataset.id, {
      version: 'v1.0.0',
      storage_key: 'datasets/binance/btcusdt_1m_2026.parquet',
      size_bytes: 10485760,
      checksum_sha256: 'a'.repeat(64),
      start_time: '2026-01-01T00:00:00.000Z',
      end_time: '2026-06-01T00:00:00.000Z',
    });

    // 3. Attempt download before publish -> Rejected
    await expect(
      authorizeDownload(
        db,
        storage,
        {
          license_key: proLic.raw_license_key,
          machine_id: proAct.machine_id,
          machine_fingerprint: 'fp-pro-machine',
          dataset_id: dataset.id,
          version: 'v1.0.0',
        },
        { licenseKeyPepper: pepper, machineHashSecret: machineSecret },
        { ip: '1.2.3.4', userAgent: 'QuantDesktop/1.0.0' },
        clock
      )
    ).rejects.toThrowError(AppError);

    // 4. Admin publishes version
    await publishDatasetVersion(db, draftVersion.id);

    // 5. FREE license tries to download -> Rejected with FEATURE_NOT_ENTITLED
    await expect(
      authorizeDownload(
        db,
        storage,
        {
          license_key: freeLic.raw_license_key,
          machine_id: freeAct.machine_id,
          machine_fingerprint: 'fp-free-machine',
          dataset_id: dataset.id,
          version: 'v1.0.0',
        },
        { licenseKeyPepper: pepper, machineHashSecret: machineSecret },
        { ip: '1.2.3.4', userAgent: 'QuantDesktop/1.0.0' },
        clock
      )
    ).rejects.toThrowError(AppError);

    // 6. PRO license successfully authorizes download
    const authResult = await authorizeDownload(
      db,
      storage,
      {
        license_key: proLic.raw_license_key,
        machine_id: proAct.machine_id,
        machine_fingerprint: 'fp-pro-machine',
        dataset_id: dataset.id,
        version: 'v1.0.0',
      },
      { licenseKeyPepper: pepper, machineHashSecret: machineSecret },
      { ip: '1.2.3.4', userAgent: 'QuantDesktop/1.0.0' },
      clock
    );

    expect(authResult.download_id).toBeDefined();
    expect(authResult.download_url).toContain('datasets/binance/btcusdt_1m_2026.parquet');
    expect(authResult.checksum_sha256).toBe('a'.repeat(64));

    // 7. Verify Audit Log was recorded
    const logs = await db.downloadLogs.list({ datasetId: dataset.id });
    expect(logs.length).toBe(1);
    expect(logs[0].status).toBe('URL_ISSUED');
  });
});
