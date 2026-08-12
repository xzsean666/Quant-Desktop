import { z } from 'zod';

export const ServerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  APP_BASE_URL: z.string().url().default('http://localhost:3000'),

  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters'),
  LICENSE_KEY_PEPPER: z.string().min(32, 'LICENSE_KEY_PEPPER must be at least 32 characters'),
  MACHINE_HASH_SECRET: z.string().min(32, 'MACHINE_HASH_SECRET must be at least 32 characters'),

  LICENSE_SIGNING_KEY_ID: z.string().min(1, 'LICENSE_SIGNING_KEY_ID is required'),
  LICENSE_SIGNING_PRIVATE_KEY: z.string().min(1, 'LICENSE_SIGNING_PRIVATE_KEY is required'),
  LICENSE_SIGNING_PUBLIC_KEY: z.string().optional(),

  S3_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().min(1).default('us-east-1'),
  S3_BUCKET: z.string().min(1, 'S3_BUCKET is required'),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_PRESIGN_TTL_SECONDS: z.coerce.number().int().min(600).max(1800).default(1800),

  REDIS_URL: z.string().optional(),
});

export type ServerConfig = z.infer<typeof ServerEnvSchema>;

export function parseServerConfig(env: Record<string, string | undefined>): ServerConfig {
  const result = ServerEnvSchema.safeParse(env);
  if (!result.success) {
    // Redact secret values: only report the field names that failed validation
    const missingOrInvalidFields = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(
      `Invalid server environment configuration:\n  - ${missingOrInvalidFields.join('\n  - ')}`
    );
  }
  return result.data;
}
