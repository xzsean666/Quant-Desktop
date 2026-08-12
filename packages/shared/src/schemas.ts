import { z } from 'zod';

export const ISODateStringSchema = z.string().datetime({ message: 'Must be a valid UTC ISO-8601 string' });

// Desktop API schemas
export const ActivateLicenseRequestSchema = z.object({
  license_key: z.string().min(1, 'license_key is required'),
  machine_fingerprint: z.string().min(1, 'machine_fingerprint is required'),
  machine_name: z.string().min(1).max(100).optional().default('Desktop'),
  platform: z.string().min(1).max(50),
  app_version: z.string().min(1).max(50),
}).strict();
export type ActivateLicenseRequest = z.infer<typeof ActivateLicenseRequestSchema>;

export const RefreshLicenseRequestSchema = z.object({
  license_key: z.string().min(1, 'license_key is required'),
  machine_id: z.string().min(1, 'machine_id is required'),
  machine_fingerprint: z.string().min(1, 'machine_fingerprint is required'),
  app_version: z.string().min(1).max(50),
}).strict();
export type RefreshLicenseRequest = z.infer<typeof RefreshLicenseRequestSchema>;

export const HeartbeatLicenseRequestSchema = z.object({
  license_key: z.string().min(1, 'license_key is required'),
  machine_id: z.string().min(1, 'machine_id is required'),
  machine_fingerprint: z.string().min(1, 'machine_fingerprint is required'),
  platform: z.string().min(1).max(50),
  app_version: z.string().min(1).max(50),
}).strict();
export type HeartbeatLicenseRequest = z.infer<typeof HeartbeatLicenseRequestSchema>;

export const DeactivateLicenseRequestSchema = z.object({
  license_key: z.string().min(1, 'license_key is required'),
  machine_id: z.string().min(1, 'machine_id is required'),
  machine_fingerprint: z.string().min(1, 'machine_fingerprint is required'),
}).strict();
export type DeactivateLicenseRequest = z.infer<typeof DeactivateLicenseRequestSchema>;

export const DownloadDataRequestSchema = z.object({
  license_key: z.string().min(1, 'license_key is required'),
  machine_id: z.string().min(1, 'machine_id is required'),
  machine_fingerprint: z.string().min(1, 'machine_fingerprint is required'),
  dataset_id: z.string().min(1, 'dataset_id is required'),
  version: z.string().min(1, 'version is required'),
}).strict();
export type DownloadDataRequest = z.infer<typeof DownloadDataRequestSchema>;

// Admin Auth Schemas
export const AdminLoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
}).strict();
export type AdminLoginRequest = z.infer<typeof AdminLoginRequestSchema>;

// Catalog Admin Schemas
export const CreateProductRequestSchema = z.object({
  code: z.string().min(2).max(50).regex(/^[A-Z0-9_]+$/, 'Code must be uppercase alphanumeric with underscores'),
  name: z.string().min(1).max(100),
}).strict();
export type CreateProductRequest = z.infer<typeof CreateProductRequestSchema>;

export const UpdateProductRequestSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  status: z.enum(['ACTIVE', 'DISABLED']).optional(),
}).strict();
export type UpdateProductRequest = z.infer<typeof UpdateProductRequestSchema>;

export const CreateFeatureRequestSchema = z.object({
  code: z.string().min(2).max(50).regex(/^[A-Z0-9_]+$/, 'Code must be uppercase alphanumeric with underscores'),
  name: z.string().min(1).max(100),
}).strict();
export type CreateFeatureRequest = z.infer<typeof CreateFeatureRequestSchema>;

export const UpdateFeatureRequestSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  status: z.enum(['ACTIVE', 'DISABLED']).optional(),
}).strict();
export type UpdateFeatureRequest = z.infer<typeof UpdateFeatureRequestSchema>;

export const CreatePlanRequestSchema = z.object({
  code: z.string().min(2).max(50).regex(/^[A-Z0-9_]+$/, 'Code must be uppercase alphanumeric with underscores'),
  name: z.string().min(1).max(100),
  feature_codes: z.array(z.string()).default([]),
}).strict();
export type CreatePlanRequest = z.infer<typeof CreatePlanRequestSchema>;

export const UpdatePlanRequestSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  status: z.enum(['ACTIVE', 'DISABLED']).optional(),
  feature_codes: z.array(z.string()).optional(),
}).strict();
export type UpdatePlanRequest = z.infer<typeof UpdatePlanRequestSchema>;

// License Admin Schemas
export const CreateLicenseRequestSchema = z.object({
  product_id: z.string().min(1),
  plan_id: z.string().min(1),
  max_machines: z.number().int().min(1).max(100).default(1),
  expires_at: ISODateStringSchema,
  prefix: z.string().max(10).optional(),
}).strict();
export type CreateLicenseRequest = z.infer<typeof CreateLicenseRequestSchema>;

export const ExtendLicenseRequestSchema = z.object({
  expires_at: ISODateStringSchema,
}).strict();
export type ExtendLicenseRequest = z.infer<typeof ExtendLicenseRequestSchema>;

export const SuspendLicenseRequestSchema = z.object({
  reason: z.string().max(255).optional(),
}).strict();
export type SuspendLicenseRequest = z.infer<typeof SuspendLicenseRequestSchema>;

// Dataset Admin Schemas
export const CreateDatasetRequestSchema = z.object({
  code: z.string().min(2).max(50).regex(/^[A-Z0-9_]+$/, 'Code must be uppercase alphanumeric with underscores'),
  name: z.string().min(1).max(100),
  exchange: z.string().min(1).max(50),
  symbol: z.string().min(1).max(50),
  timeframe: z.string().min(1).max(20),
  storage_provider: z.string().min(1).max(20).default('S3'),
}).strict();
export type CreateDatasetRequest = z.infer<typeof CreateDatasetRequestSchema>;

export const UpdateDatasetRequestSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  status: z.enum(['ACTIVE', 'DISABLED']).optional(),
}).strict();
export type UpdateDatasetRequest = z.infer<typeof UpdateDatasetRequestSchema>;

export const CreateDatasetVersionRequestSchema = z.object({
  version: z.string().min(1).max(50),
  storage_key: z.string().min(1).max(500),
  size_bytes: z.number().int().nonnegative(),
  checksum_sha256: z.string().regex(/^[a-f0-9]{64}$/i, 'Must be 64-character SHA-256 hex string'),
  start_time: ISODateStringSchema,
  end_time: ISODateStringSchema,
}).strict();
export type CreateDatasetVersionRequest = z.infer<typeof CreateDatasetVersionRequestSchema>;

// Software Release Admin Schemas
export const CreateSoftwareReleaseRequestSchema = z.object({
  version: z.string().min(1).max(50),
  platform: z.string().min(1).max(50),
  architecture: z.string().min(1).max(50),
  download_url: z.string().url(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i, 'Must be 64-character SHA-256 hex string'),
  mandatory: z.boolean().default(false),
}).strict();
export type CreateSoftwareReleaseRequest = z.infer<typeof CreateSoftwareReleaseRequestSchema>;
