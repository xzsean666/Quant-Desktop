import type { DatabasePort } from '@quant/database';
import type { StoragePort } from '@quant/storage';
import {
  AppError,
  ErrorCodes,
  generateId,
  type Clock,
  SystemClock,
  type DownloadDataRequest,
} from '@quant/shared';
import {
  hashLicenseKey,
  hashMachineFingerprint,
  hashIpAndUserAgent,
  assertLicenseEligible,
  checkFeatureEntitlement,
} from '@quant/license';

export interface DownloadApplicationConfig {
  licenseKeyPepper: string;
  machineHashSecret: string;
  presignTtlSeconds?: number;
}

export interface RequestClientMetadata {
  ip: string;
  userAgent: string;
}

export interface DownloadAuthResult {
  download_id: string;
  dataset_id: string;
  version: string;
  download_url: string;
  expires_in: number;
  checksum_sha256: string;
}

export async function authorizeDownload(
  db: DatabasePort,
  storage: StoragePort,
  input: DownloadDataRequest,
  config: DownloadApplicationConfig,
  clientMeta: RequestClientMetadata,
  clock: Clock = new SystemClock()
): Promise<DownloadAuthResult> {
  const now = clock.now();

  // 1. Verify License
  const keyHash = hashLicenseKey(input.license_key, config.licenseKeyPepper);
  const license = await db.licenses.findByKeyHash(keyHash);
  if (!license) {
    throw new AppError(ErrorCodes.INVALID_LICENSE_KEY, 'Invalid license key');
  }

  assertLicenseEligible(license, now);

  // 2. Verify Feature Entitlement (FEATURE_DATA_DOWNLOAD)
  const featureCodes = license.plan.features.map((f) => f.code);
  checkFeatureEntitlement(featureCodes, 'FEATURE_DATA_DOWNLOAD');

  // 3. Verify Machine Binding
  const machineHash = hashMachineFingerprint(input.machine_fingerprint, config.machineHashSecret);
  const machine = await db.machines.findById(input.machine_id);
  if (!machine || machine.licenseId !== license.id || machine.machineHash !== machineHash) {
    throw new AppError(ErrorCodes.MACHINE_NOT_BOUND, 'Machine is not bound to this license');
  }

  // 4. Verify Dataset & Published Version
  const dataset = await db.datasets.findById(input.dataset_id);
  if (!dataset || dataset.status !== 'ACTIVE') {
    throw new AppError(ErrorCodes.DATASET_NOT_FOUND, `Dataset '${input.dataset_id}' not found or inactive`);
  }

  const version = await db.datasetVersions.findByDatasetAndVersion(input.dataset_id, input.version);
  if (!version) {
    throw new AppError(
      ErrorCodes.DATASET_VERSION_NOT_FOUND,
      `Version '${input.version}' not found for dataset '${dataset.code}'`
    );
  }

  if (version.status !== 'PUBLISHED') {
    throw new AppError(
      ErrorCodes.DATASET_VERSION_NOT_PUBLISHED,
      `Dataset version '${input.version}' is in status '${version.status}', not published`
    );
  }

  // 5. Create Audit Log (AUTHORIZED status)
  const ttl = config.presignTtlSeconds || 1800;
  const expiresAt = new Date(now.getTime() + ttl * 1000);
  const { ipHash, userAgentHash } = hashIpAndUserAgent(
    clientMeta.ip,
    clientMeta.userAgent,
    config.machineHashSecret
  );

  const downloadId = generateId('DL');
  const logRecord = await db.downloadLogs.create({
    id: downloadId,
    licenseId: license.id,
    machineId: machine.id,
    datasetId: dataset.id,
    datasetVersionId: version.id,
    requestedAt: now,
    expiresAt,
    status: 'AUTHORIZED',
    ipHash,
    userAgentHash,
  });

  // 6. Generate presigned URL via StoragePort
  try {
    const downloadUrl = await storage.generatePresignedGetUrl(version.storageKey, ttl);
    await db.downloadLogs.updateStatus(logRecord.id, 'URL_ISSUED');

    return {
      download_id: downloadId,
      dataset_id: dataset.id,
      version: version.version,
      download_url: downloadUrl,
      expires_in: ttl,
      checksum_sha256: version.checksumSha256,
    };
  } catch (err) {
    await db.downloadLogs.updateStatus(logRecord.id, 'FAILED');
    throw err;
  }
}
