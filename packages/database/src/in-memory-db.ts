import type {
  DatabasePort,
  UserRecord,
  AdminSessionRecord,
  ProductRecord,
  PlanRecord,
  PlanWithFeaturesRecord,
  FeatureRecord,
  LicenseRecord,
  LicenseWithDetailsRecord,
  MachineRecord,
  DatasetRecord,
  DatasetVersionRecord,
  DownloadLogRecord,
  SoftwareReleaseRecord,
  UserRepository,
  AdminSessionRepository,
  ProductRepository,
  FeatureRepository,
  PlanRepository,
  LicenseRepository,
  MachineRepository,
  DatasetRepository,
  DatasetVersionRepository,
  DownloadLogRepository,
  SoftwareReleaseRepository,
} from './ports';

export class InMemoryDatabasePort implements DatabasePort {
  public usersMap = new Map<string, UserRecord>();
  public sessionsMap = new Map<string, AdminSessionRecord>();
  public productsMap = new Map<string, ProductRecord>();
  public featuresMap = new Map<string, FeatureRecord>();
  public plansMap = new Map<string, PlanRecord>();
  public planFeaturesMap = new Map<string, Set<string>>(); // planId -> Set<featureId>
  public licensesMap = new Map<string, LicenseRecord>();
  public machinesMap = new Map<string, MachineRecord>();
  public datasetsMap = new Map<string, DatasetRecord>();
  public datasetVersionsMap = new Map<string, DatasetVersionRecord>();
  public downloadLogsMap = new Map<string, DownloadLogRecord>();
  public softwareReleasesMap = new Map<string, SoftwareReleaseRecord>();

  public users: UserRepository;
  public sessions: AdminSessionRepository;
  public products: ProductRepository;
  public features: FeatureRepository;
  public plans: PlanRepository;
  public licenses: LicenseRepository;
  public machines: MachineRepository;
  public datasets: DatasetRepository;
  public datasetVersions: DatasetVersionRepository;
  public downloadLogs: DownloadLogRepository;
  public softwareReleases: SoftwareReleaseRepository;

  constructor() {
    this.users = this.createUsersRepo();
    this.sessions = this.createSessionsRepo();
    this.products = this.createProductsRepo();
    this.features = this.createFeaturesRepo();
    this.plans = this.createPlansRepo();
    this.licenses = this.createLicensesRepo();
    this.machines = this.createMachinesRepo();
    this.datasets = this.createDatasetsRepo();
    this.datasetVersions = this.createDatasetVersionsRepo();
    this.downloadLogs = this.createDownloadLogsRepo();
    this.softwareReleases = this.createSoftwareReleasesRepo();
  }

  public async transaction<T>(fn: (tx: DatabasePort) => Promise<T>): Promise<T> {
    // In-memory single-thread sync simulation
    return fn(this);
  }

  private createUsersRepo(): UserRepository {
    return {
      findById: async (id) => this.usersMap.get(id) || null,
      findByEmail: async (email) => {
        for (const u of this.usersMap.values()) {
          if (u.email.toLowerCase() === email.toLowerCase()) return u;
        }
        return null;
      },
      create: async (data) => {
        const now = new Date();
        const record: UserRecord = { ...data, createdAt: now, updatedAt: now };
        this.usersMap.set(data.id, record);
        return record;
      },
      update: async (id, data) => {
        const existing = this.usersMap.get(id);
        if (!existing) throw new Error('User not found');
        const updated: UserRecord = { ...existing, ...data, updatedAt: new Date() };
        this.usersMap.set(id, updated);
        return updated;
      },
      list: async () => Array.from(this.usersMap.values()),
    };
  }

  private createSessionsRepo(): AdminSessionRepository {
    return {
      createSession: async (data) => {
        const now = new Date();
        const record: AdminSessionRecord = { ...data, createdAt: now, lastSeenAt: now };
        this.sessionsMap.set(data.id, record);
        return record;
      },
      findValidSessionByTokenHash: async (tokenHash, now) => {
        for (const session of this.sessionsMap.values()) {
          if (session.tokenHash === tokenHash) {
            if (session.revokedAt || session.expiresAt <= now) return null;
            const user = this.usersMap.get(session.userId);
            if (!user || user.status !== 'ACTIVE') return null;
            return { ...session, user };
          }
        }
        return null;
      },
      updateLastSeen: async (sessionId, lastSeen) => {
        const s = this.sessionsMap.get(sessionId);
        if (s) s.lastSeenAt = lastSeen;
      },
      revokeSession: async (sessionId, revokedAt) => {
        const s = this.sessionsMap.get(sessionId);
        if (s) s.revokedAt = revokedAt;
      },
      revokeAllUserSessions: async (userId, revokedAt) => {
        for (const s of this.sessionsMap.values()) {
          if (s.userId === userId && !s.revokedAt) {
            s.revokedAt = revokedAt;
          }
        }
      },
    };
  }

  private createProductsRepo(): ProductRepository {
    return {
      findAll: async () => Array.from(this.productsMap.values()),
      findById: async (id) => this.productsMap.get(id) || null,
      findByCode: async (code) => {
        for (const p of this.productsMap.values()) {
          if (p.code === code) return p;
        }
        return null;
      },
      create: async (data) => {
        const now = new Date();
        const record: ProductRecord = { ...data, createdAt: now, updatedAt: now };
        this.productsMap.set(data.id, record);
        return record;
      },
      update: async (id, data) => {
        const existing = this.productsMap.get(id);
        if (!existing) throw new Error('Product not found');
        const updated: ProductRecord = { ...existing, ...data, updatedAt: new Date() };
        this.productsMap.set(id, updated);
        return updated;
      },
    };
  }

  private createFeaturesRepo(): FeatureRepository {
    return {
      findAll: async () => Array.from(this.featuresMap.values()),
      findById: async (id) => this.featuresMap.get(id) || null,
      findByCode: async (code) => {
        for (const f of this.featuresMap.values()) {
          if (f.code === code) return f;
        }
        return null;
      },
      create: async (data) => {
        const now = new Date();
        const record: FeatureRecord = { ...data, createdAt: now, updatedAt: now };
        this.featuresMap.set(data.id, record);
        return record;
      },
      update: async (id, data) => {
        const existing = this.featuresMap.get(id);
        if (!existing) throw new Error('Feature not found');
        const updated: FeatureRecord = { ...existing, ...data, updatedAt: new Date() };
        this.featuresMap.set(id, updated);
        return updated;
      },
    };
  }

  private createPlansRepo(): PlanRepository {
    const toPlanWithFeatures = (plan: PlanRecord): PlanWithFeaturesRecord => {
      const fIds = this.planFeaturesMap.get(plan.id) || new Set();
      const features = Array.from(fIds)
        .map((fId) => this.featuresMap.get(fId))
        .filter((f): f is FeatureRecord => Boolean(f));
      return { ...plan, features };
    };

    return {
      findAll: async () => Array.from(this.plansMap.values()).map(toPlanWithFeatures),
      findById: async (id) => {
        const p = this.plansMap.get(id);
        return p ? toPlanWithFeatures(p) : null;
      },
      findByCode: async (code) => {
        for (const p of this.plansMap.values()) {
          if (p.code === code) return toPlanWithFeatures(p);
        }
        return null;
      },
      create: async (data, featureIds = []) => {
        const now = new Date();
        const record: PlanRecord = { ...data, createdAt: now, updatedAt: now };
        this.plansMap.set(data.id, record);
        this.planFeaturesMap.set(data.id, new Set(featureIds));
        return toPlanWithFeatures(record);
      },
      update: async (id, data, featureIds) => {
        const existing = this.plansMap.get(id);
        if (!existing) throw new Error('Plan not found');
        const updated: PlanRecord = { ...existing, ...data, updatedAt: new Date() };
        this.plansMap.set(id, updated);
        if (featureIds !== undefined) {
          this.planFeaturesMap.set(id, new Set(featureIds));
        }
        return toPlanWithFeatures(updated);
      },
    };
  }

  private createLicensesRepo(): LicenseRepository {
    const toLicenseWithDetails = (license: LicenseRecord): LicenseWithDetailsRecord => {
      const product = this.productsMap.get(license.productId)!;
      const plan = this.plans.findById(license.planId);
      const machines = Array.from(this.machinesMap.values()).filter((m) => m.licenseId === license.id);

      const fIds = this.planFeaturesMap.get(license.planId) || new Set();
      const features = Array.from(fIds)
        .map((fId) => this.featuresMap.get(fId))
        .filter((f): f is FeatureRecord => Boolean(f));
      const planRecord = this.plansMap.get(license.planId)!;

      return {
        ...license,
        product,
        plan: { ...planRecord, features },
        machines,
      };
    };

    return {
      findById: async (id) => {
        const l = this.licensesMap.get(id);
        return l ? toLicenseWithDetails(l) : null;
      },
      findByKeyHash: async (keyHash) => {
        for (const l of this.licensesMap.values()) {
          if (l.licenseKeyHash === keyHash) return toLicenseWithDetails(l);
        }
        return null;
      },
      list: async (filter) => {
        return Array.from(this.licensesMap.values())
          .filter((l) => {
            if (filter?.productId && l.productId !== filter.productId) return false;
            if (filter?.planId && l.planId !== filter.planId) return false;
            if (filter?.status && l.status !== filter.status) return false;
            return true;
          })
          .map(toLicenseWithDetails);
      },
      create: async (data) => {
        const now = new Date();
        const record: LicenseRecord = { ...data, createdAt: now, updatedAt: now };
        this.licensesMap.set(data.id, record);
        return record;
      },
      update: async (id, data) => {
        const existing = this.licensesMap.get(id);
        if (!existing) throw new Error('License not found');
        const updated: LicenseRecord = { ...existing, ...data, updatedAt: new Date() };
        this.licensesMap.set(id, updated);
        return updated;
      },
    };
  }

  private createMachinesRepo(): MachineRepository {
    return {
      findById: async (id) => this.machinesMap.get(id) || null,
      findByLicenseAndHash: async (licenseId, machineHash) => {
        for (const m of this.machinesMap.values()) {
          if (m.licenseId === licenseId && m.machineHash === machineHash) return m;
        }
        return null;
      },
      listByLicense: async (licenseId) => {
        return Array.from(this.machinesMap.values()).filter((m) => m.licenseId === licenseId);
      },
      create: async (data) => {
        const now = new Date();
        const record: MachineRecord = { ...data, createdAt: now, lastSeenAt: now };
        this.machinesMap.set(data.id, record);
        return record;
      },
      updateLastSeen: async (id, data) => {
        const existing = this.machinesMap.get(id);
        if (!existing) throw new Error('Machine not found');
        const updated: MachineRecord = {
          ...existing,
          lastSeenAt: data.lastSeenAt,
          ...(data.platform ? { platform: data.platform } : {}),
          ...(data.appVersion ? { appVersion: data.appVersion } : {}),
        };
        this.machinesMap.set(id, updated);
        return updated;
      },
      delete: async (id) => {
        this.machinesMap.delete(id);
      },
      countByLicense: async (licenseId) => {
        let count = 0;
        for (const m of this.machinesMap.values()) {
          if (m.licenseId === licenseId) count++;
        }
        return count;
      },
    };
  }

  private createDatasetsRepo(): DatasetRepository {
    return {
      findAll: async () => Array.from(this.datasetsMap.values()),
      findById: async (id) => this.datasetsMap.get(id) || null,
      findByCode: async (code) => {
        for (const d of this.datasetsMap.values()) {
          if (d.code === code) return d;
        }
        return null;
      },
      create: async (data) => {
        const now = new Date();
        const record: DatasetRecord = { ...data, createdAt: now, updatedAt: now };
        this.datasetsMap.set(data.id, record);
        return record;
      },
      update: async (id, data) => {
        const existing = this.datasetsMap.get(id);
        if (!existing) throw new Error('Dataset not found');
        const updated: DatasetRecord = { ...existing, ...data, updatedAt: new Date() };
        this.datasetsMap.set(id, updated);
        return updated;
      },
    };
  }

  private createDatasetVersionsRepo(): DatasetVersionRepository {
    return {
      findById: async (id) => this.datasetVersionsMap.get(id) || null,
      findByDatasetAndVersion: async (datasetId, version) => {
        for (const v of this.datasetVersionsMap.values()) {
          if (v.datasetId === datasetId && v.version === version) return v;
        }
        return null;
      },
      listByDataset: async (datasetId, status) => {
        return Array.from(this.datasetVersionsMap.values()).filter((v) => {
          if (v.datasetId !== datasetId) return false;
          if (status && v.status !== status) return false;
          return true;
        });
      },
      create: async (data) => {
        const now = new Date();
        const record: DatasetVersionRecord = { ...data, createdAt: now };
        this.datasetVersionsMap.set(data.id, record);
        return record;
      },
      updateStatus: async (id, status) => {
        const existing = this.datasetVersionsMap.get(id);
        if (!existing) throw new Error('DatasetVersion not found');
        const updated: DatasetVersionRecord = { ...existing, status };
        this.datasetVersionsMap.set(id, updated);
        return updated;
      },
    };
  }

  private createDownloadLogsRepo(): DownloadLogRepository {
    return {
      create: async (data) => {
        const now = new Date();
        const record: DownloadLogRecord = { ...data, createdAt: now };
        this.downloadLogsMap.set(data.id, record);
        return record;
      },
      findById: async (id) => this.downloadLogsMap.get(id) || null,
      updateStatus: async (id, status) => {
        const existing = this.downloadLogsMap.get(id);
        if (existing) existing.status = status;
      },
      list: async (filter) => {
        let logs = Array.from(this.downloadLogsMap.values());
        if (filter?.licenseId) logs = logs.filter((l) => l.licenseId === filter.licenseId);
        if (filter?.datasetId) logs = logs.filter((l) => l.datasetId === filter.datasetId);
        if (filter?.status) logs = logs.filter((l) => l.status === filter.status);
        logs.sort((a, b) => b.requestedAt.getTime() - a.requestedAt.getTime());
        if (filter?.limit) logs = logs.slice(0, filter.limit);
        return logs;
      },
    };
  }

  private createSoftwareReleasesRepo(): SoftwareReleaseRepository {
    return {
      findLatestPublished: async (platform, architecture) => {
        const matching = Array.from(this.softwareReleasesMap.values()).filter(
          (r) =>
            r.status === 'PUBLISHED' &&
            r.platform.toLowerCase() === platform.toLowerCase() &&
            r.architecture.toLowerCase() === architecture.toLowerCase()
        );
        if (matching.length === 0) return null;
        matching.sort((a, b) => {
          const dateA = a.publishedAt ? a.publishedAt.getTime() : a.createdAt.getTime();
          const dateB = b.publishedAt ? b.publishedAt.getTime() : b.createdAt.getTime();
          if (dateB !== dateA) return dateB - dateA;
          return b.version.localeCompare(a.version, undefined, { numeric: true });
        });
        return matching[0] || null;
      },
      listPublished: async () => {
        return Array.from(this.softwareReleasesMap.values())
          .filter((r) => r.status === 'PUBLISHED')
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      },
      listAll: async () => {
        return Array.from(this.softwareReleasesMap.values()).sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        );
      },
      findById: async (id) => this.softwareReleasesMap.get(id) || null,
      create: async (data) => {
        const now = new Date();
        const record: SoftwareReleaseRecord = { ...data, createdAt: now };
        this.softwareReleasesMap.set(data.id, record);
        return record;
      },
      update: async (id, data) => {
        const existing = this.softwareReleasesMap.get(id);
        if (!existing) throw new Error('Release not found');
        const updated: SoftwareReleaseRecord = { ...existing, ...data };
        this.softwareReleasesMap.set(id, updated);
        return updated;
      },
    };
  }
}
