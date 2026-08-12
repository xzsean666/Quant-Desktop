import type {
  DatabasePort,
  DatasetRecord,
  DatasetVersionRecord,
} from '@quant/database';
import {
  AppError,
  ErrorCodes,
  generateId,
  type CreateDatasetRequest,
  type UpdateDatasetRequest,
  type CreateDatasetVersionRequest,
} from '@quant/shared';

export async function listDatasets(
  db: DatabasePort,
  onlyActive = false
): Promise<DatasetRecord[]> {
  const datasets = await db.datasets.findAll();
  return onlyActive ? datasets.filter((d) => d.status === 'ACTIVE') : datasets;
}

export async function getDatasetDetail(
  db: DatabasePort,
  id: string
): Promise<{ dataset: DatasetRecord; versions: DatasetVersionRecord[] }> {
  const dataset = await db.datasets.findById(id);
  if (!dataset) {
    throw new AppError(ErrorCodes.DATASET_NOT_FOUND, `Dataset '${id}' not found`);
  }
  const versions = await db.datasetVersions.listByDataset(id);
  return { dataset, versions };
}

export async function createDataset(
  db: DatabasePort,
  input: CreateDatasetRequest
): Promise<DatasetRecord> {
  const existing = await db.datasets.findByCode(input.code);
  if (existing) {
    throw new AppError(ErrorCodes.CONFLICT, `Dataset with code '${input.code}' already exists`);
  }

  return db.datasets.create({
    id: generateId('DS'),
    code: input.code,
    name: input.name,
    exchange: input.exchange,
    symbol: input.symbol,
    timeframe: input.timeframe,
    storageProvider: input.storage_provider || 'S3',
    status: 'ACTIVE',
  });
}

export async function updateDataset(
  db: DatabasePort,
  id: string,
  input: UpdateDatasetRequest
): Promise<DatasetRecord> {
  const dataset = await db.datasets.findById(id);
  if (!dataset) {
    throw new AppError(ErrorCodes.DATASET_NOT_FOUND, `Dataset '${id}' not found`);
  }
  return db.datasets.update(id, input);
}

export async function createDatasetVersion(
  db: DatabasePort,
  datasetId: string,
  input: CreateDatasetVersionRequest
): Promise<DatasetVersionRecord> {
  const dataset = await db.datasets.findById(datasetId);
  if (!dataset) {
    throw new AppError(ErrorCodes.DATASET_NOT_FOUND, `Dataset '${datasetId}' not found`);
  }

  const existingVersion = await db.datasetVersions.findByDatasetAndVersion(
    datasetId,
    input.version
  );
  if (existingVersion) {
    throw new AppError(
      ErrorCodes.CONFLICT,
      `Version '${input.version}' already exists for dataset '${dataset.code}'`
    );
  }

  return db.datasetVersions.create({
    id: generateId('VER'),
    datasetId,
    version: input.version,
    storageKey: input.storage_key,
    sizeBytes: input.size_bytes,
    checksumSha256: input.checksum_sha256,
    startTime: new Date(input.start_time),
    endTime: new Date(input.end_time),
    status: 'DRAFT',
  });
}

export async function publishDatasetVersion(
  db: DatabasePort,
  versionId: string
): Promise<DatasetVersionRecord> {
  const version = await db.datasetVersions.findById(versionId);
  if (!version) {
    throw new AppError(ErrorCodes.DATASET_VERSION_NOT_FOUND, `Version '${versionId}' not found`);
  }
  return db.datasetVersions.updateStatus(versionId, 'PUBLISHED');
}

export async function deprecateDatasetVersion(
  db: DatabasePort,
  versionId: string
): Promise<DatasetVersionRecord> {
  const version = await db.datasetVersions.findById(versionId);
  if (!version) {
    throw new AppError(ErrorCodes.DATASET_VERSION_NOT_FOUND, `Version '${versionId}' not found`);
  }
  return db.datasetVersions.updateStatus(versionId, 'DEPRECATED');
}
