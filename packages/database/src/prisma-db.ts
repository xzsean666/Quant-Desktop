import { PrismaClient } from '@prisma/client';
import type {
  DatabasePort,
  UserRecord,
  AdminSessionRecord,
  ProductRecord,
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

export class PrismaDatabasePort implements DatabasePort {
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

  constructor(private readonly prisma: PrismaClient) {
    this.users = {
      findById: async (id) => (await this.prisma.user.findUnique({ where: { id } })) as UserRecord | null,
      findByEmail: async (email) => (await this.prisma.user.findUnique({ where: { email } })) as UserRecord | null,
      create: async (data) => (await this.prisma.user.create({ data })) as UserRecord,
      update: async (id, data) => (await this.prisma.user.update({ where: { id }, data })) as UserRecord,
      list: async () => (await this.prisma.user.findMany()) as UserRecord[],
    };

    this.sessions = {
      createSession: async (data) => (await this.prisma.adminSession.create({ data })) as AdminSessionRecord,
      findValidSessionByTokenHash: async (tokenHash, now) => {
        const session = await this.prisma.adminSession.findUnique({
          where: { tokenHash },
          include: { user: true },
        });
        if (!session || session.revokedAt || session.expiresAt <= now) return null;
        if (session.user.status !== 'ACTIVE') return null;
        return session as (AdminSessionRecord & { user: UserRecord });
      },
      updateLastSeen: async (id, lastSeenAt) => {
        await this.prisma.adminSession.update({ where: { id }, data: { lastSeenAt } });
      },
      revokeSession: async (id, revokedAt) => {
        await this.prisma.adminSession.update({ where: { id }, data: { revokedAt } });
      },
      revokeAllUserSessions: async (userId, revokedAt) => {
        await this.prisma.adminSession.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt },
        });
      },
    };

    this.products = {
      findAll: async () => (await this.prisma.product.findMany()) as ProductRecord[],
      findById: async (id) => (await this.prisma.product.findUnique({ where: { id } })) as ProductRecord | null,
      findByCode: async (code) => (await this.prisma.product.findUnique({ where: { code } })) as ProductRecord | null,
      create: async (data) => (await this.prisma.product.create({ data })) as ProductRecord,
      update: async (id, data) => (await this.prisma.product.update({ where: { id }, data })) as ProductRecord,
    };

    this.features = {
      findAll: async () => (await this.prisma.feature.findMany()) as FeatureRecord[],
      findById: async (id) => (await this.prisma.feature.findUnique({ where: { id } })) as FeatureRecord | null,
      findByCode: async (code) => (await this.prisma.feature.findUnique({ where: { code } })) as FeatureRecord | null,
      create: async (data) => (await this.prisma.feature.create({ data })) as FeatureRecord,
      update: async (id, data) => (await this.prisma.feature.update({ where: { id }, data })) as FeatureRecord,
    };

    this.plans = {
      findAll: async () => {
        const list = await this.prisma.plan.findMany({
          include: { planFeatures: { include: { feature: true } } },
        });
        return list.map((p) => ({
          id: p.id,
          code: p.code,
          name: p.name,
          status: p.status as 'ACTIVE' | 'DISABLED',
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
          features: p.planFeatures.map((pf) => pf.feature as FeatureRecord),
        }));
      },
      findById: async (id) => {
        const p = await this.prisma.plan.findUnique({
          where: { id },
          include: { planFeatures: { include: { feature: true } } },
        });
        if (!p) return null;
        return {
          id: p.id,
          code: p.code,
          name: p.name,
          status: p.status as 'ACTIVE' | 'DISABLED',
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
          features: p.planFeatures.map((pf) => pf.feature as FeatureRecord),
        };
      },
      findByCode: async (code) => {
        const p = await this.prisma.plan.findUnique({
          where: { code },
          include: { planFeatures: { include: { feature: true } } },
        });
        if (!p) return null;
        return {
          id: p.id,
          code: p.code,
          name: p.name,
          status: p.status as 'ACTIVE' | 'DISABLED',
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
          features: p.planFeatures.map((pf) => pf.feature as FeatureRecord),
        };
      },
      create: async (data, featureIds = []) => {
        const created = await this.prisma.plan.create({
          data: {
            ...data,
            planFeatures: {
              create: featureIds.map((featureId) => ({ featureId })),
            },
          },
          include: { planFeatures: { include: { feature: true } } },
        });
        return {
          id: created.id,
          code: created.code,
          name: created.name,
          status: created.status as 'ACTIVE' | 'DISABLED',
          createdAt: created.createdAt,
          updatedAt: created.updatedAt,
          features: created.planFeatures.map((pf) => pf.feature as FeatureRecord),
        };
      },
      update: async (id, data, featureIds) => {
        if (featureIds !== undefined) {
          await this.prisma.planFeature.deleteMany({ where: { planId: id } });
          await this.prisma.planFeature.createMany({
            data: featureIds.map((featureId) => ({ planId: id, featureId })),
          });
        }
        const updated = await this.prisma.plan.update({
          where: { id },
          data,
          include: { planFeatures: { include: { feature: true } } },
        });
        return {
          id: updated.id,
          code: updated.code,
          name: updated.name,
          status: updated.status as 'ACTIVE' | 'DISABLED',
          createdAt: updated.createdAt,
          updatedAt: updated.updatedAt,
          features: updated.planFeatures.map((pf) => pf.feature as FeatureRecord),
        };
      },
    };

    this.licenses = {
      findById: async (id) => {
        const l = await this.prisma.license.findUnique({
          where: { id },
          include: {
            product: true,
            plan: { include: { planFeatures: { include: { feature: true } } } },
            machines: true,
          },
        });
        if (!l) return null;
        return {
          id: l.id,
          licenseKeyHash: l.licenseKeyHash,
          licenseKeyPrefix: l.licenseKeyPrefix,
          productId: l.productId,
          planId: l.planId,
          status: l.status as 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED',
          maxMachines: l.maxMachines,
          expiresAt: l.expiresAt,
          createdAt: l.createdAt,
          updatedAt: l.updatedAt,
          product: l.product as ProductRecord,
          plan: {
            id: l.plan.id,
            code: l.plan.code,
            name: l.plan.name,
            status: l.plan.status as 'ACTIVE' | 'DISABLED',
            createdAt: l.plan.createdAt,
            updatedAt: l.plan.updatedAt,
            features: l.plan.planFeatures.map((pf) => pf.feature as FeatureRecord),
          },
          machines: l.machines as MachineRecord[],
        };
      },
      findByKeyHash: async (licenseKeyHash) => {
        const l = await this.prisma.license.findUnique({
          where: { licenseKeyHash },
          include: {
            product: true,
            plan: { include: { planFeatures: { include: { feature: true } } } },
            machines: true,
          },
        });
        if (!l) return null;
        return {
          id: l.id,
          licenseKeyHash: l.licenseKeyHash,
          licenseKeyPrefix: l.licenseKeyPrefix,
          productId: l.productId,
          planId: l.planId,
          status: l.status as 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED',
          maxMachines: l.maxMachines,
          expiresAt: l.expiresAt,
          createdAt: l.createdAt,
          updatedAt: l.updatedAt,
          product: l.product as ProductRecord,
          plan: {
            id: l.plan.id,
            code: l.plan.code,
            name: l.plan.name,
            status: l.plan.status as 'ACTIVE' | 'DISABLED',
            createdAt: l.plan.createdAt,
            updatedAt: l.plan.updatedAt,
            features: l.plan.planFeatures.map((pf) => pf.feature as FeatureRecord),
          },
          machines: l.machines as MachineRecord[],
        };
      },
      list: async (filter) => {
        const list = await this.prisma.license.findMany({
          where: {
            productId: filter?.productId,
            planId: filter?.planId,
            status: filter?.status,
          },
          include: {
            product: true,
            plan: { include: { planFeatures: { include: { feature: true } } } },
            machines: true,
          },
        });
        return list.map((l) => ({
          id: l.id,
          licenseKeyHash: l.licenseKeyHash,
          licenseKeyPrefix: l.licenseKeyPrefix,
          productId: l.productId,
          planId: l.planId,
          status: l.status as 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED',
          maxMachines: l.maxMachines,
          expiresAt: l.expiresAt,
          createdAt: l.createdAt,
          updatedAt: l.updatedAt,
          product: l.product as ProductRecord,
          plan: {
            id: l.plan.id,
            code: l.plan.code,
            name: l.plan.name,
            status: l.plan.status as 'ACTIVE' | 'DISABLED',
            createdAt: l.plan.createdAt,
            updatedAt: l.plan.updatedAt,
            features: l.plan.planFeatures.map((pf) => pf.feature as FeatureRecord),
          },
          machines: l.machines as MachineRecord[],
        }));
      },
      create: async (data) => (await this.prisma.license.create({ data })) as LicenseRecord,
      update: async (id, data) => (await this.prisma.license.update({ where: { id }, data })) as LicenseRecord,
    };

    this.machines = {
      findById: async (id) => (await this.prisma.machine.findUnique({ where: { id } })) as MachineRecord | null,
      findByLicenseAndHash: async (licenseId, machineHash) =>
        (await this.prisma.machine.findUnique({
          where: { licenseId_machineHash: { licenseId, machineHash } },
        })) as MachineRecord | null,
      listByLicense: async (licenseId) =>
        (await this.prisma.machine.findMany({ where: { licenseId } })) as MachineRecord[],
      create: async (data) => (await this.prisma.machine.create({ data })) as MachineRecord,
      updateLastSeen: async (id, data) =>
        (await this.prisma.machine.update({ where: { id }, data })) as MachineRecord,
      delete: async (id) => {
        await this.prisma.machine.delete({ where: { id } });
      },
      countByLicense: async (licenseId) => this.prisma.machine.count({ where: { licenseId } }),
    };

    this.datasets = {
      findAll: async () => (await this.prisma.dataset.findMany()) as DatasetRecord[],
      findById: async (id) => (await this.prisma.dataset.findUnique({ where: { id } })) as DatasetRecord | null,
      findByCode: async (code) => (await this.prisma.dataset.findUnique({ where: { code } })) as DatasetRecord | null,
      create: async (data) => (await this.prisma.dataset.create({ data })) as DatasetRecord,
      update: async (id, data) => (await this.prisma.dataset.update({ where: { id }, data })) as DatasetRecord,
    };

    this.datasetVersions = {
      findById: async (id) => (await this.prisma.datasetVersion.findUnique({ where: { id } })) as DatasetVersionRecord | null,
      findByDatasetAndVersion: async (datasetId, version) =>
        (await this.prisma.datasetVersion.findUnique({
          where: { datasetId_version: { datasetId, version } },
        })) as DatasetVersionRecord | null,
      listByDataset: async (datasetId, status) =>
        (await this.prisma.datasetVersion.findMany({
          where: { datasetId, status },
        })) as DatasetVersionRecord[],
      create: async (data) => (await this.prisma.datasetVersion.create({ data })) as DatasetVersionRecord,
      updateStatus: async (id, status) =>
        (await this.prisma.datasetVersion.update({ where: { id }, data: { status } })) as DatasetVersionRecord,
    };

    this.downloadLogs = {
      create: async (data) => (await this.prisma.downloadLog.create({ data })) as DownloadLogRecord,
      findById: async (id) => (await this.prisma.downloadLog.findUnique({ where: { id } })) as DownloadLogRecord | null,
      updateStatus: async (id, status) => {
        await this.prisma.downloadLog.update({ where: { id }, data: { status } });
      },
      list: async (filter) =>
        (await this.prisma.downloadLog.findMany({
          where: {
            licenseId: filter?.licenseId,
            datasetId: filter?.datasetId,
            status: filter?.status,
          },
          orderBy: { requestedAt: 'desc' },
          take: filter?.limit,
        })) as DownloadLogRecord[],
    };

    this.softwareReleases = {
      findLatestPublished: async (platform, architecture) => {
        return (await this.prisma.softwareVersion.findFirst({
          where: {
            status: 'PUBLISHED',
            platform: { equals: platform, mode: 'insensitive' },
            architecture: { equals: architecture, mode: 'insensitive' },
          },
          orderBy: { publishedAt: 'desc' },
        })) as SoftwareReleaseRecord | null;
      },
      listPublished: async () =>
        (await this.prisma.softwareVersion.findMany({
          where: { status: 'PUBLISHED' },
          orderBy: { publishedAt: 'desc' },
        })) as SoftwareReleaseRecord[],
      listAll: async () =>
        (await this.prisma.softwareVersion.findMany({
          orderBy: { createdAt: 'desc' },
        })) as SoftwareReleaseRecord[],
      findById: async (id) => (await this.prisma.softwareVersion.findUnique({ where: { id } })) as SoftwareReleaseRecord | null,
      create: async (data) => (await this.prisma.softwareVersion.create({ data })) as SoftwareReleaseRecord,
      update: async (id, data) => (await this.prisma.softwareVersion.update({ where: { id }, data })) as SoftwareReleaseRecord,
    };
  }

  public async transaction<T>(fn: (tx: DatabasePort) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(async (txClient) => {
      const txPort = new PrismaDatabasePort(txClient as PrismaClient);
      return fn(txPort);
    });
  }
}
