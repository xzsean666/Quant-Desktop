import type { DatabasePort, SoftwareReleaseRecord } from '@quant/database';
import {
  AppError,
  ErrorCodes,
  generateId,
  type CreateSoftwareReleaseRequest,
} from '@quant/shared';

export async function getLatestSoftwareRelease(
  db: DatabasePort,
  platform: string,
  architecture: string
): Promise<SoftwareReleaseRecord | null> {
  return db.softwareReleases.findLatestPublished(platform, architecture);
}

export async function listPublishedReleases(
  db: DatabasePort
): Promise<SoftwareReleaseRecord[]> {
  return db.softwareReleases.listPublished();
}

export async function listAllReleases(
  db: DatabasePort
): Promise<SoftwareReleaseRecord[]> {
  return db.softwareReleases.listAll();
}

export async function createSoftwareRelease(
  db: DatabasePort,
  input: CreateSoftwareReleaseRequest
): Promise<SoftwareReleaseRecord> {
  return db.softwareReleases.create({
    id: generateId('REL'),
    version: input.version,
    platform: input.platform,
    architecture: input.architecture,
    downloadUrl: input.download_url,
    sha256: input.sha256,
    mandatory: input.mandatory || false,
    status: 'PUBLISHED',
    publishedAt: new Date(),
  });
}

export async function updateSoftwareReleaseStatus(
  db: DatabasePort,
  id: string,
  status: 'PUBLISHED' | 'DRAFT' | 'DEPRECATED'
): Promise<SoftwareReleaseRecord> {
  const release = await db.softwareReleases.findById(id);
  if (!release) {
    throw new AppError(ErrorCodes.RELEASE_NOT_FOUND, `Software release '${id}' not found`);
  }
  return db.softwareReleases.update(id, {
    status,
    publishedAt: status === 'PUBLISHED' ? new Date() : release.publishedAt,
  });
}
