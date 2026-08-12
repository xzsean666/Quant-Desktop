import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDatabasePort, seedDatabase } from '@quant/database';
import { FixedClock, AppError, ErrorCodes } from '@quant/shared';
import {
  generateEd25519KeyPair,
  verifySignedLicense,
} from '@quant/license';
import {
  createLicense,
  activateLicense,
  refreshLicense,
  heartbeatLicense,
  getLicenseStatus,
  suspendLicense,
  resumeLicense,
  revokeLicense,
  deactivateLicense,
} from '../../apps/web/lib/application/license';
import { createPlan } from '../../apps/web/lib/application/catalog';

describe('Integration: License Lifecycle & Authorization', () => {
  let db: InMemoryDatabasePort;
  let clock: FixedClock;
  let keyPair: ReturnType<typeof generateEd25519KeyPair>;

  const config = {
    licenseKeyPepper: 'test-license-key-pepper-32-chars-long!',
    machineHashSecret: 'test-machine-hash-secret-32-chars-len!',
    signingPrivateKey: '',
    signingKeyId: 'test-key-2026',
  };

  beforeEach(async () => {
    db = new InMemoryDatabasePort();
    clock = new FixedClock('2026-08-11T12:00:00.000Z');
    keyPair = generateEd25519KeyPair();
    config.signingPrivateKey = keyPair.privateKeyPem;

    await seedDatabase(db);
  });

  it('executes the full license lifecycle: creation, activation, idempotent re-activation, limits, verification, refresh, heartbeat, revocation', async () => {
    const product = (await db.products.findByCode('QUANT_DESKTOP'))!;
    const proPlan = (await db.plans.findByCode('PRO'))!;

    // 1. Admin creates PRO license (max 1 machine, 1 year validity)
    const { license, raw_license_key } = await createLicense(
      db,
      {
        product_id: product.id,
        plan_id: proPlan.id,
        max_machines: 1,
        expires_at: '2027-08-11T12:00:00.000Z',
      },
      config.licenseKeyPepper
    );

    expect(raw_license_key).toBeDefined();
    expect(license.licenseKeyHash).not.toBe(raw_license_key);

    // 2. Desktop activates on Machine A
    const activation1 = await activateLicense(
      db,
      {
        license_key: raw_license_key,
        machine_fingerprint: 'hw-mac-address-00-11-22',
        machine_name: 'Workstation 1',
        platform: 'linux',
        app_version: '1.0.0',
      },
      config,
      clock
    );

    expect(activation1.product).toBe('QUANT_DESKTOP');
    expect(activation1.plan).toBe('PRO');
    expect(activation1.features).toContain('FEATURE_BACKTEST');
    expect(activation1.features).toContain('FEATURE_DATA_DOWNLOAD');

    // 3. Desktop verifies offline license with public key
    const verification = verifySignedLicense(activation1.signed_license, keyPair.publicKeyPem, {
      expectedAud: 'quant-desktop',
      expectedIss: 'quant-license-server',
      now: clock.now(),
    });
    expect(verification.valid).toBe(true);
    expect(verification.payload?.machine_id).toBe(activation1.machine_id);

    // 4. Idempotent re-activation on Machine A returns same machine_id without increasing machine count
    const reactivation = await activateLicense(
      db,
      {
        license_key: raw_license_key,
        machine_fingerprint: 'hw-mac-address-00-11-22',
        machine_name: 'Workstation 1 Renamed',
        platform: 'linux',
        app_version: '1.0.1',
      },
      config,
      clock
    );
    expect(reactivation.machine_id).toBe(activation1.machine_id);
    expect(await db.machines.countByLicense(license.id)).toBe(1);

    // 5. Activation on Machine B exceeds limit of 1 machine -> Rejected
    await expect(
      activateLicense(
        db,
        {
          license_key: raw_license_key,
          machine_fingerprint: 'hw-mac-address-33-44-55',
          machine_name: 'Laptop',
          platform: 'darwin',
          app_version: '1.0.0',
        },
        config,
        clock
      )
    ).rejects.toThrowError(AppError);

    // 6. Heartbeat updates lastSeenAt
    clock.advanceSeconds(3600);
    const heartbeat = await heartbeatLicense(
      db,
      {
        license_key: raw_license_key,
        machine_id: activation1.machine_id,
        machine_fingerprint: 'hw-mac-address-00-11-22',
        platform: 'linux',
        app_version: '1.0.1',
      },
      config,
      clock
    );
    expect(heartbeat.status).toBe('ACTIVE');

    // 7. Refresh license
    const refreshed = await refreshLicense(
      db,
      {
        license_key: raw_license_key,
        machine_id: activation1.machine_id,
        machine_fingerprint: 'hw-mac-address-00-11-22',
        app_version: '1.0.1',
      },
      config,
      clock
    );
    expect(refreshed.signed_license).toBeDefined();

    // 8. License query status
    const status = await getLicenseStatus(
      db,
      raw_license_key,
      activation1.machine_id,
      'hw-mac-address-00-11-22',
      config,
      clock
    );
    expect(status.status).toBe('ACTIVE');
    expect(status.machine.id).toBe(activation1.machine_id);

    // 9. Admin suspends license -> refresh is blocked
    await suspendLicense(db, license.id);
    await expect(
      refreshLicense(
        db,
        {
          license_key: raw_license_key,
          machine_id: activation1.machine_id,
          machine_fingerprint: 'hw-mac-address-00-11-22',
          app_version: '1.0.1',
        },
        config,
        clock
      )
    ).rejects.toThrowError(AppError);

    // 10. Admin resumes license
    await resumeLicense(db, license.id);
    expect(
      (
        await refreshLicense(
          db,
          {
            license_key: raw_license_key,
            machine_id: activation1.machine_id,
            machine_fingerprint: 'hw-mac-address-00-11-22',
            app_version: '1.0.1',
          },
          config,
          clock
        )
      ).signed_license
    ).toBeDefined();

    // 11. Admin revokes license -> refresh permanently fails
    await revokeLicense(db, license.id);
    await expect(
      refreshLicense(
        db,
        {
          license_key: raw_license_key,
          machine_id: activation1.machine_id,
          machine_fingerprint: 'hw-mac-address-00-11-22',
          app_version: '1.0.1',
        },
        config,
        clock
      )
    ).rejects.toThrowError(AppError);
  });
});
