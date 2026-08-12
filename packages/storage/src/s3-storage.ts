import { S3Client, GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { StoragePort } from './ports';
import { AppError, ErrorCodes } from '@quant/shared';

export interface S3StorageConfig {
  bucket: string;
  region?: string;
  endpoint?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
}

export class S3StoragePort implements StoragePort {
  private client: S3Client;
  private bucket: string;

  constructor(config: S3StorageConfig) {
    this.bucket = config.bucket;
    this.client = new S3Client({
      region: config.region || 'us-east-1',
      ...(config.endpoint ? { endpoint: config.endpoint, forcePathStyle: true } : {}),
      ...(config.accessKeyId && config.secretAccessKey
        ? {
            credentials: {
              accessKeyId: config.accessKeyId,
              secretAccessKey: config.secretAccessKey,
            },
          }
        : {}),
    });
  }

  public async generatePresignedGetUrl(
    storageKey: string,
    expiresInSeconds: number = 1800
  ): Promise<string> {
    // Clamp between 600 and 1800 seconds as per SPEC
    const clampedTtl = Math.max(600, Math.min(1800, expiresInSeconds));

    try {
      const command = new GetObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
      });

      return await getSignedUrl(this.client, command, { expiresIn: clampedTtl });
    } catch {
      throw new AppError(
        ErrorCodes.STORAGE_UNAVAILABLE,
        'Failed to generate temporary download URL from storage provider'
      );
    }
  }

  public async checkObjectExists(storageKey: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucket,
          Key: storageKey,
        })
      );
      return true;
    } catch {
      return false;
    }
  }
}
