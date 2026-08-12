import type {
  DatabasePort,
  LicenseWithDetailsRecord,
  LicenseRecord,
} from '@quant/database';
import {
  AppError,
  ErrorCodes,
  generateId,
  type Clock,
  SystemClock,
  type CreateLicenseRequest,
  type ExtendLicenseRequest,
  type ActivateLicenseRequest,
  type RefreshLicenseRequest,
  type HeartbeatLicenseRequest,
  type DeactivateLicenseRequest,
} from '@quant/shared';
import {
  generateRandomLicenseKey,
  hashLicenseKey,
  hashMachineFingerprint,
  assertLicenseEligible,
  checkMachineLimit,
  buildSignedPayload,
  signLicensePayload,
} from '@quant/license';

export interface LicenseApplicationConfig {
  licenseKeyPepper: string;
  machineHashSecret: string;
  signingPrivateKey: string;
  signingKeyId: string;
}

export interface CreateLicenseResult {
  license: LicenseRecord;
  raw_license_key: string;
}

export interface ActivationResult {
  license_id: string;
  machine_id: string;
  product: string;
  plan: string;
  features: string[];
  signed_license: string;
  expires_at: string;
}

export interface HeartbeatResult {
  status: string;
  server_time: string;
  next_heartbeat_at: string;
}

export async function createLicense(
  db: DatabasePort,
  input: CreateLicenseRequest,
  pepper: string
): Promise<CreateLicenseResult> {
  const product = await db.products.findById(input.product_id);
  if (!product) {
    throw new AppError(ErrorCodes.PRODUCT_NOT_FOUND, `Product '${input.product_id}' not found`);
  }

  const plan = await db.plans.findById(input.plan_id);
  if (!plan) {
    throw new AppError(ErrorCodes.PLAN_NOT_FOUND, `Plan '${input.plan_id}' not found`);
  }

  const { rawKey, prefix } = generateRandomLicenseKey(input.prefix || plan.code);
  const keyHash = hashLicenseKey(rawKey, pepper);

  const license = await db.licenses.create({
    id: generateId('LIC'),
    licenseKeyHash: keyHash,
    licenseKeyPrefix: prefix,
    productId: product.id,
    planId: plan.id,
    status: 'ACTIVE',
    maxMachines: input.max_machines,
    expiresAt: new Date(input.expires_at),
  });

  return {
    license,
    raw_license_key: rawKey,
  };
}

export async function listLicenses(
  db: DatabasePort,
  filter?: { productId?: string; planId?: string; status?: string }
): Promise<LicenseWithDetailsRecord[]> {
  return db.licenses.list(filter);
}

export async function getLicenseDetail(
  db: DatabasePort,
  id: string
): Promise<LicenseWithDetailsRecord> {
  const license = await db.licenses.findById(id);
  if (!license) {
    throw new AppError(ErrorCodes.LICENSE_NOT_FOUND, `License not found with id '${id}'`);
  }
  return license;
}

export async function revokeLicense(
  db: DatabasePort,
  id: string
): Promise<LicenseRecord> {
  const license = await db.licenses.findById(id);
  if (!license) {
    throw new AppError(ErrorCodes.LICENSE_NOT_FOUND, `License not found with id '${id}'`);
  }
  return db.licenses.update(id, { status: 'REVOKED' });
}

export async function suspendLicense(
  db: DatabasePort,
  id: string
): Promise<LicenseRecord> {
  const license = await db.licenses.findById(id);
  if (!license) {
    throw new AppError(ErrorCodes.LICENSE_NOT_FOUND, `License not found with id '${id}'`);
  }
  return db.licenses.update(id, { status: 'SUSPENDED' });
}

export async function resumeLicense(
  db: DatabasePort,
  id: string
): Promise<LicenseRecord> {
  const license = await db.licenses.findById(id);
  if (!license) {
    throw new AppError(ErrorCodes.LICENSE_NOT_FOUND, `License not found with id '${id}'`);
  }
  return db.licenses.update(id, { status: 'ACTIVE' });
}

export async function extendLicense(
  db: DatabasePort,
  id: string,
  input: ExtendLicenseRequest
): Promise<LicenseRecord> {
  const license = await db.licenses.findById(id);
  if (!license) {
    throw new AppError(ErrorCodes.LICENSE_NOT_FOUND, `License not found with id '${id}'`);
  }
  return db.licenses.update(id, { expiresAt: new Date(input.expires_at) });
}

export async function resetMachine(
  db: DatabasePort,
  licenseId: string,
  machineId: string
): Promise<void> {
  const machine = await db.machines.findById(machineId);
  if (!machine || machine.licenseId !== licenseId) {
    throw new AppError(ErrorCodes.MACHINE_NOT_FOUND, `Machine '${machineId}' not found on this license`);
  }
  await db.machines.delete(machineId);
}

export async function activateLicense(
  db: DatabasePort,
  input: ActivateLicenseRequest,
  config: LicenseApplicationConfig,
  clock: Clock = new SystemClock()
): Promise<ActivationResult> {
  const keyHash = hashLicenseKey(input.license_key, config.licenseKeyPepper);
  const license = await db.licenses.findByKeyHash(keyHash);
  if (!license) {
    throw new AppError(ErrorCodes.INVALID_LICENSE_KEY, 'Invalid license key');
  }

  const now = clock.now();
  assertLicenseEligible(license, now);

  const machineHash = hashMachineFingerprint(input.machine_fingerprint, config.machineHashSecret);

  // Check if machine is already bound
  let machine = await db.machines.findByLicenseAndHash(license.id, machineHash);

  if (machine) {
    // Idempotent re-activation
    machine = await db.machines.updateLastSeen(machine.id, {
      lastSeenAt: now,
      platform: input.platform,
      appVersion: input.app_version,
    });
  } else {
    // Check machine limit
    const currentMachineCount = await db.machines.countByLicense(license.id);
    checkMachineLimit(currentMachineCount, license.maxMachines);

    machine = await db.machines.create({
      id: generateId('MAC'),
      licenseId: license.id,
      machineHash,
      name: input.machine_name || 'Desktop',
      platform: input.platform,
      appVersion: input.app_version,
    });
  }

  // Feature snapshot
  const featureCodes = license.plan.features.map((f) => f.code);

  const payload = buildSignedPayload({
    licenseId: license.id,
    productCode: license.product.code,
    planCode: license.plan.code,
    machineId: machine.id,
    features: featureCodes,
    issuedAt: now,
    expiresAt: license.expiresAt,
    keyId: config.signingKeyId,
  });

  const signedLicense = signLicensePayload(payload, config.signingPrivateKey, config.signingKeyId);

  return {
    license_id: license.id,
    machine_id: machine.id,
    product: license.product.code,
    plan: license.plan.code,
    features: featureCodes,
    signed_license: signedLicense,
    expires_at: license.expiresAt.toISOString(),
  };
}

export async function refreshLicense(
  db: DatabasePort,
  input: RefreshLicenseRequest,
  config: LicenseApplicationConfig,
  clock: Clock = new SystemClock()
): Promise<ActivationResult> {
  const keyHash = hashLicenseKey(input.license_key, config.licenseKeyPepper);
  const license = await db.licenses.findByKeyHash(keyHash);
  if (!license) {
    throw new AppError(ErrorCodes.INVALID_LICENSE_KEY, 'Invalid license key');
  }

  const now = clock.now();
  assertLicenseEligible(license, now);

  const machineHash = hashMachineFingerprint(input.machine_fingerprint, config.machineHashSecret);
  const machine = await db.machines.findById(input.machine_id);
  if (!machine || machine.licenseId !== license.id || machine.machineHash !== machineHash) {
    throw new AppError(ErrorCodes.MACHINE_NOT_BOUND, 'Machine is not bound to this license');
  }

  await db.machines.updateLastSeen(machine.id, {
    lastSeenAt: now,
    appVersion: input.app_version,
  });

  // Re-read latest plan features
  const featureCodes = license.plan.features.map((f) => f.code);

  const payload = buildSignedPayload({
    licenseId: license.id,
    productCode: license.product.code,
    planCode: license.plan.code,
    machineId: machine.id,
    features: featureCodes,
    issuedAt: now,
    expiresAt: license.expiresAt,
    keyId: config.signingKeyId,
  });

  const signedLicense = signLicensePayload(payload, config.signingPrivateKey, config.signingKeyId);

  return {
    license_id: license.id,
    machine_id: machine.id,
    product: license.product.code,
    plan: license.plan.code,
    features: featureCodes,
    signed_license: signedLicense,
    expires_at: license.expiresAt.toISOString(),
  };
}

export async function heartbeatLicense(
  db: DatabasePort,
  input: HeartbeatLicenseRequest,
  config: LicenseApplicationConfig,
  clock: Clock = new SystemClock()
): Promise<HeartbeatResult> {
  const keyHash = hashLicenseKey(input.license_key, config.licenseKeyPepper);
  const license = await db.licenses.findByKeyHash(keyHash);
  if (!license) {
    throw new AppError(ErrorCodes.INVALID_LICENSE_KEY, 'Invalid license key');
  }

  const now = clock.now();
  assertLicenseEligible(license, now);

  const machineHash = hashMachineFingerprint(input.machine_fingerprint, config.machineHashSecret);
  const machine = await db.machines.findById(input.machine_id);
  if (!machine || machine.licenseId !== license.id || machine.machineHash !== machineHash) {
    throw new AppError(ErrorCodes.MACHINE_NOT_BOUND, 'Machine is not bound to this license');
  }

  await db.machines.updateLastSeen(machine.id, {
    lastSeenAt: now,
    platform: input.platform,
    appVersion: input.app_version,
  });

  const nextHeartbeat = new Date(now.getTime() + 86400 * 1000); // 24 hours
  return {
    status: 'ACTIVE',
    server_time: now.toISOString(),
    next_heartbeat_at: nextHeartbeat.toISOString(),
  };
}

export async function getLicenseStatus(
  db: DatabasePort,
  key: string,
  machineId: string,
  fingerprint: string,
  config: LicenseApplicationConfig,
  clock: Clock = new SystemClock()
) {
  const keyHash = hashLicenseKey(key, config.licenseKeyPepper);
  const license = await db.licenses.findByKeyHash(keyHash);
  if (!license) {
    throw new AppError(ErrorCodes.INVALID_LICENSE_KEY, 'Invalid license key');
  }

  const machineHash = hashMachineFingerprint(fingerprint, config.machineHashSecret);
  const machine = await db.machines.findById(machineId);
  if (!machine || machine.licenseId !== license.id || machine.machineHash !== machineHash) {
    throw new AppError(ErrorCodes.MACHINE_NOT_BOUND, 'Machine is not bound to this license');
  }

  return {
    license_id: license.id,
    prefix: license.licenseKeyPrefix,
    product: license.product.code,
    plan: license.plan.code,
    status: license.status,
    expires_at: license.expiresAt.toISOString(),
    features: license.plan.features.map((f) => f.code),
    machine: {
      id: machine.id,
      name: machine.name,
      platform: machine.platform,
      app_version: machine.appVersion,
      last_seen_at: machine.lastSeenAt.toISOString(),
    },
  };
}

export async function deactivateLicense(
  db: DatabasePort,
  input: DeactivateLicenseRequest,
  config: LicenseApplicationConfig
): Promise<void> {
  const keyHash = hashLicenseKey(input.license_key, config.licenseKeyPepper);
  const license = await db.licenses.findByKeyHash(keyHash);
  if (!license) {
    throw new AppError(ErrorCodes.INVALID_LICENSE_KEY, 'Invalid license key');
  }

  const machineHash = hashMachineFingerprint(input.machine_fingerprint, config.machineHashSecret);
  const machine = await db.machines.findById(input.machine_id);
  if (!machine || machine.licenseId !== license.id || machine.machineHash !== machineHash) {
    throw new AppError(ErrorCodes.MACHINE_NOT_BOUND, 'Machine is not bound to this license');
  }

  await db.machines.delete(machine.id);
}
