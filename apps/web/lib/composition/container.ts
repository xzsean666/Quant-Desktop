import { PrismaClient } from '@prisma/client';
import {
  type DatabasePort,
  PrismaDatabasePort,
  InMemoryDatabasePort,
} from '@quant/database';
import {
  type StoragePort,
  S3StoragePort,
  InMemoryStoragePort,
} from '@quant/storage';
import {
  type ServerConfig,
  parseServerConfig,
  type Clock,
  SystemClock,
} from '@quant/shared';
import { type RateLimitPort, InMemoryRateLimitPort } from './ratelimit';

let cachedConfig: ServerConfig | null = null;
let cachedDatabase: DatabasePort | null = null;
let cachedStorage: StoragePort | null = null;
let cachedRateLimit: RateLimitPort | null = null;
const systemClock: Clock = new SystemClock();

export function getServerConfig(): ServerConfig {
  if (!cachedConfig) {
    // Provide safe development fallback if not set during tests/local dev
    const env = { ...process.env };
    if (!env.DATABASE_URL) {
      env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/quant_license_dev';
    }
    if (!env.SESSION_SECRET) {
      env.SESSION_SECRET = 'dev-session-secret-32-characters-minimum-length!';
    }
    if (!env.LICENSE_KEY_PEPPER) {
      env.LICENSE_KEY_PEPPER = 'dev-license-key-pepper-32-chars-minimum-length!';
    }
    if (!env.MACHINE_HASH_SECRET) {
      env.MACHINE_HASH_SECRET = 'dev-machine-hash-secret-32-chars-minimum-len!';
    }
    if (!env.LICENSE_SIGNING_KEY_ID) {
      env.LICENSE_SIGNING_KEY_ID = 'license-signing-key-2026-01';
    }
    if (!env.LICENSE_SIGNING_PRIVATE_KEY) {
      // In dev fallback, generated key is used
      env.LICENSE_SIGNING_PRIVATE_KEY = 'dev-key-placeholder';
    }
    if (!env.S3_BUCKET) {
      env.S3_BUCKET = 'quant-datasets';
    }
    cachedConfig = parseServerConfig(env);
  }
  return cachedConfig;
}

export function setTestDatabase(db: DatabasePort): void {
  cachedDatabase = db;
}

export function setTestStorage(storage: StoragePort): void {
  cachedStorage = storage;
}

export function getDatabase(): DatabasePort {
  if (!cachedDatabase) {
    if (process.env.NODE_ENV === 'test' || process.env.USE_IN_MEMORY_DB === 'true') {
      cachedDatabase = new InMemoryDatabasePort();
    } else {
      const prisma = new PrismaClient();
      cachedDatabase = new PrismaDatabasePort(prisma);
    }
  }
  return cachedDatabase;
}

export function getStorage(): StoragePort {
  if (!cachedStorage) {
    const config = getServerConfig();
    if (process.env.NODE_ENV === 'test' || process.env.USE_IN_MEMORY_STORAGE === 'true') {
      cachedStorage = new InMemoryStoragePort();
    } else {
      cachedStorage = new S3StoragePort({
        bucket: config.S3_BUCKET,
        region: config.S3_REGION,
        endpoint: config.S3_ENDPOINT,
        accessKeyId: config.S3_ACCESS_KEY_ID,
        secretAccessKey: config.S3_SECRET_ACCESS_KEY,
      });
    }
  }
  return cachedStorage;
}

export function getRateLimiter(): RateLimitPort {
  if (!cachedRateLimit) {
    cachedRateLimit = new InMemoryRateLimitPort();
  }
  return cachedRateLimit;
}

export function getClock(): Clock {
  return systemClock;
}
