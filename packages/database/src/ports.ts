export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: 'ADMIN' | 'OPERATOR';
  status: 'ACTIVE' | 'SUSPENDED' | 'DISABLED';
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminSessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  lastSeenAt: Date;
}

export interface ProductRecord {
  id: string;
  code: string;
  name: string;
  status: 'ACTIVE' | 'DISABLED';
  createdAt: Date;
  updatedAt: Date;
}

export interface FeatureRecord {
  id: string;
  code: string;
  name: string;
  status: 'ACTIVE' | 'DISABLED';
  createdAt: Date;
  updatedAt: Date;
}

export interface PlanRecord {
  id: string;
  code: string;
  name: string;
  status: 'ACTIVE' | 'DISABLED';
  createdAt: Date;
  updatedAt: Date;
}

export interface PlanWithFeaturesRecord extends PlanRecord {
  features: FeatureRecord[];
}

export interface LicenseRecord {
  id: string;
  licenseKeyHash: string;
  licenseKeyPrefix: string;
  productId: string;
  planId: string;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED';
  maxMachines: number;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface LicenseWithDetailsRecord extends LicenseRecord {
  product: ProductRecord;
  plan: PlanWithFeaturesRecord;
  machines: MachineRecord[];
}

export interface MachineRecord {
  id: string;
  licenseId: string;
  machineHash: string;
  name: string;
  platform: string;
  appVersion: string;
  lastSeenAt: Date;
  createdAt: Date;
}

export interface DatasetRecord {
  id: string;
  code: string;
  name: string;
  exchange: string;
  symbol: string;
  timeframe: string;
  storageProvider: string;
  status: 'ACTIVE' | 'DISABLED';
  createdAt: Date;
  updatedAt: Date;
}

export interface DatasetVersionRecord {
  id: string;
  datasetId: string;
  version: string;
  storageKey: string;
  sizeBytes: bigint | number;
  checksumSha256: string;
  startTime: Date;
  endTime: Date;
  status: 'DRAFT' | 'PUBLISHED' | 'DEPRECATED';
  createdAt: Date;
}

export interface DownloadLogRecord {
  id: string;
  licenseId: string;
  machineId: string;
  datasetId: string;
  datasetVersionId: string;
  requestedAt: Date;
  expiresAt: Date;
  status: 'AUTHORIZED' | 'URL_ISSUED' | 'FAILED';
  ipHash: string;
  userAgentHash: string;
  createdAt: Date;
}

export interface SoftwareReleaseRecord {
  id: string;
  version: string;
  platform: string;
  architecture: string;
  downloadUrl: string;
  sha256: string;
  mandatory: boolean;
  status: 'DRAFT' | 'PUBLISHED' | 'DEPRECATED';
  createdAt: Date;
  publishedAt: Date | null;
}

// Repositories interfaces
export interface UserRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  create(data: Omit<UserRecord, 'createdAt' | 'updatedAt'>): Promise<UserRecord>;
  update(id: string, data: Partial<Omit<UserRecord, 'id' | 'createdAt' | 'updatedAt'>>): Promise<UserRecord>;
  list(): Promise<UserRecord[]>;
}

export interface AdminSessionRepository {
  createSession(data: Omit<AdminSessionRecord, 'createdAt' | 'lastSeenAt'>): Promise<AdminSessionRecord>;
  findValidSessionByTokenHash(tokenHash: string, now: Date): Promise<(AdminSessionRecord & { user: UserRecord }) | null>;
  updateLastSeen(sessionId: string, lastSeen: Date): Promise<void>;
  revokeSession(sessionId: string, revokedAt: Date): Promise<void>;
  revokeAllUserSessions(userId: string, revokedAt: Date): Promise<void>;
}

export interface ProductRepository {
  findAll(): Promise<ProductRecord[]>;
  findById(id: string): Promise<ProductRecord | null>;
  findByCode(code: string): Promise<ProductRecord | null>;
  create(data: Omit<ProductRecord, 'createdAt' | 'updatedAt'>): Promise<ProductRecord>;
  update(id: string, data: Partial<Omit<ProductRecord, 'id' | 'code' | 'createdAt' | 'updatedAt'>>): Promise<ProductRecord>;
}

export interface FeatureRepository {
  findAll(): Promise<FeatureRecord[]>;
  findById(id: string): Promise<FeatureRecord | null>;
  findByCode(code: string): Promise<FeatureRecord | null>;
  create(data: Omit<FeatureRecord, 'createdAt' | 'updatedAt'>): Promise<FeatureRecord>;
  update(id: string, data: Partial<Omit<FeatureRecord, 'id' | 'code' | 'createdAt' | 'updatedAt'>>): Promise<FeatureRecord>;
}

export interface PlanRepository {
  findAll(): Promise<PlanWithFeaturesRecord[]>;
  findById(id: string): Promise<PlanWithFeaturesRecord | null>;
  findByCode(code: string): Promise<PlanWithFeaturesRecord | null>;
  create(data: Omit<PlanRecord, 'createdAt' | 'updatedAt'>, featureIds?: string[]): Promise<PlanWithFeaturesRecord>;
  update(id: string, data: Partial<Omit<PlanRecord, 'id' | 'code' | 'createdAt' | 'updatedAt'>>, featureIds?: string[]): Promise<PlanWithFeaturesRecord>;
}

export interface LicenseRepository {
  findById(id: string): Promise<LicenseWithDetailsRecord | null>;
  findByKeyHash(keyHash: string): Promise<LicenseWithDetailsRecord | null>;
  list(filter?: { productId?: string; planId?: string; status?: string }): Promise<LicenseWithDetailsRecord[]>;
  create(data: Omit<LicenseRecord, 'createdAt' | 'updatedAt'>): Promise<LicenseRecord>;
  update(id: string, data: Partial<Omit<LicenseRecord, 'id' | 'licenseKeyHash' | 'licenseKeyPrefix' | 'createdAt' | 'updatedAt'>>): Promise<LicenseRecord>;
}

export interface MachineRepository {
  findById(id: string): Promise<MachineRecord | null>;
  findByLicenseAndHash(licenseId: string, machineHash: string): Promise<MachineRecord | null>;
  listByLicense(licenseId: string): Promise<MachineRecord[]>;
  create(data: Omit<MachineRecord, 'createdAt' | 'lastSeenAt'>): Promise<MachineRecord>;
  updateLastSeen(id: string, data: { lastSeenAt: Date; platform?: string; appVersion?: string }): Promise<MachineRecord>;
  delete(id: string): Promise<void>;
  countByLicense(licenseId: string): Promise<number>;
}

export interface DatasetRepository {
  findAll(): Promise<DatasetRecord[]>;
  findById(id: string): Promise<DatasetRecord | null>;
  findByCode(code: string): Promise<DatasetRecord | null>;
  create(data: Omit<DatasetRecord, 'createdAt' | 'updatedAt'>): Promise<DatasetRecord>;
  update(id: string, data: Partial<Omit<DatasetRecord, 'id' | 'code' | 'createdAt' | 'updatedAt'>>): Promise<DatasetRecord>;
}

export interface DatasetVersionRepository {
  findById(id: string): Promise<DatasetVersionRecord | null>;
  findByDatasetAndVersion(datasetId: string, version: string): Promise<DatasetVersionRecord | null>;
  listByDataset(datasetId: string, status?: 'PUBLISHED' | 'DRAFT' | 'DEPRECATED'): Promise<DatasetVersionRecord[]>;
  create(data: Omit<DatasetVersionRecord, 'createdAt'>): Promise<DatasetVersionRecord>;
  updateStatus(id: string, status: 'PUBLISHED' | 'DEPRECATED'): Promise<DatasetVersionRecord>;
}

export interface DownloadLogRepository {
  create(data: Omit<DownloadLogRecord, 'createdAt'>): Promise<DownloadLogRecord>;
  findById(id: string): Promise<DownloadLogRecord | null>;
  updateStatus(id: string, status: 'AUTHORIZED' | 'URL_ISSUED' | 'FAILED'): Promise<void>;
  list(filter?: { licenseId?: string; datasetId?: string; status?: string; limit?: number }): Promise<DownloadLogRecord[]>;
}

export interface SoftwareReleaseRepository {
  findLatestPublished(platform: string, architecture: string): Promise<SoftwareReleaseRecord | null>;
  listPublished(): Promise<SoftwareReleaseRecord[]>;
  listAll(): Promise<SoftwareReleaseRecord[]>;
  findById(id: string): Promise<SoftwareReleaseRecord | null>;
  create(data: Omit<SoftwareReleaseRecord, 'createdAt'>): Promise<SoftwareReleaseRecord>;
  update(id: string, data: Partial<Omit<SoftwareReleaseRecord, 'id' | 'createdAt'>>): Promise<SoftwareReleaseRecord>;
}

export interface DatabasePort {
  users: UserRepository;
  sessions: AdminSessionRepository;
  products: ProductRepository;
  features: FeatureRepository;
  plans: PlanRepository;
  licenses: LicenseRepository;
  machines: MachineRepository;
  datasets: DatasetRepository;
  datasetVersions: DatasetVersionRepository;
  downloadLogs: DownloadLogRepository;
  softwareReleases: SoftwareReleaseRepository;
  transaction<T>(fn: (tx: DatabasePort) => Promise<T>): Promise<T>;
}
