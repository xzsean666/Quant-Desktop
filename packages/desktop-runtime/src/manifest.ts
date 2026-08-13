import { z } from 'zod';
import { ISODateStringSchema } from '@quant/shared';

// Supported Engine Profiles
export const EngineProfileModeSchema = z.enum([
  'DEMO_VNPY',
  'BACKTEST_VNPY',
  'LIVE_VNPY',
]);
export type EngineProfileMode = z.infer<typeof EngineProfileModeSchema>;

export const DemoProviderSchema = z.enum(['PAPER_LOCAL', 'GATEWAY_SIM']);
export type DemoProvider = z.infer<typeof DemoProviderSchema>;

export const EngineProfileSchema = z.object({
  mode: EngineProfileModeSchema,
  demo_provider: DemoProviderSchema.optional().default('PAPER_LOCAL'),
  active_gateway_id: z.string().optional(),
  active_config_id: z.string().optional(),
  strategy_id: z.string().optional(),
  run_id: z.string().optional(),
  dataset_id: z.string().optional(),
  allow_network: z.boolean().default(false),
  allow_live_secrets: z.boolean().default(false),
}).strict();
export type EngineProfile = z.infer<typeof EngineProfileSchema>;

// Gateway Manifest definitions
export const VnpyGatewayCategorySchema = z.enum([
  'trading',
  'datafeed',
  'service',
]);
export type VnpyGatewayCategory = z.infer<typeof VnpyGatewayCategorySchema>;

export const GatewayFieldTypeSchema = z.enum([
  'text',
  'password',
  'number',
  'file',
  'select',
]);
export type GatewayFieldType = z.infer<typeof GatewayFieldTypeSchema>;

export const VnpyGatewayFieldSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  kind: GatewayFieldTypeSchema,
  required: z.boolean().default(true),
  secret: z.boolean().default(false),
  default_value: z.union([z.string(), z.number()]).optional(),
  placeholder: z.string().optional(),
  options: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  validation: z.string().optional(),
  allowed_in: z.array(z.enum(['DEMO', 'LIVE', 'BACKTEST'])).default(['DEMO', 'LIVE']),
}).strict();
export type VnpyGatewayField = z.infer<typeof VnpyGatewayFieldSchema>;

export const VnpyGatewayEndpointSchema = z.object({
  name: z.string().min(1),
  host: z.string().min(1),
  port: z.number().int().positive(),
  environment: z.enum(['DEMO', 'LIVE', 'TEST']),
}).strict();
export type VnpyGatewayEndpoint = z.infer<typeof VnpyGatewayEndpointSchema>;

export const VnpyGatewayCapabilitiesSchema = z.object({
  tick: z.boolean().default(false),
  historical_bars: z.boolean().default(false),
  order: z.boolean().default(false),
  cancel: z.boolean().default(false),
  account: z.boolean().default(false),
  positions: z.boolean().default(false),
  simulated: z.boolean().default(false),
}).strict();
export type VnpyGatewayCapabilities = z.infer<typeof VnpyGatewayCapabilitiesSchema>;

export const VnpyGatewayManifestSchema = z.object({
  gateway_id: z.string().min(1),
  display_name: z.string().min(1),
  package_name: z.string().min(1),
  package_version: z.string().min(1),
  engine_version: z.string().min(1),
  category: VnpyGatewayCategorySchema,
  markets: z.array(z.string()).min(1),
  environments: z.array(z.enum(['DEMO', 'LIVE', 'BACKTEST'])).min(1),
  fields: z.array(VnpyGatewayFieldSchema),
  endpoints: z.array(VnpyGatewayEndpointSchema).optional().default([]),
  capabilities: VnpyGatewayCapabilitiesSchema,
  exchange_mapping_version: z.string().default('1.0.0'),
  timezone: z.string().default('Asia/Shanghai'),
  docs_url: z.string().default(''),
  support_status: z.enum(['VERIFIED', 'CANDIDATE', 'UNAVAILABLE']).default('VERIFIED'),
}).strict();
export type VnpyGatewayManifest = z.infer<typeof VnpyGatewayManifestSchema>;

// Gateway Configuration Schema
export const VnpyGatewayConfigSchema = z.object({
  config_id: z.string().min(1),
  gateway_id: z.string().min(1),
  manifest_version: z.string().min(1),
  engine_version: z.string().min(1),
  environment: z.enum(['DEMO', 'LIVE', 'BACKTEST']),
  endpoint_name: z.string().optional(),
  fields: z.record(z.unknown()),
  secret_ref: z.string().optional(),
  account_alias: z.string().min(1),
  symbol_mapping_version: z.string().default('1.0.0'),
  is_active: z.boolean().default(false),
  created_at: ISODateStringSchema,
  updated_at: ISODateStringSchema,
}).strict();
export type VnpyGatewayConfig = z.infer<typeof VnpyGatewayConfigSchema>;

// Python Runtime Manifest Schema
export const GatewayPackageInfoSchema = z.object({
  name: z.string().min(1),
  version: z.string().min(1),
  license: z.string().optional(),
}).strict();

export const RuntimeManifestSchema = z.object({
  runtime_id: z.string().min(1),
  python_version: z.string().min(1),
  vnpy_version: z.string().min(1),
  gateway_packages: z.array(GatewayPackageInfoSchema),
  strategy_apps: z.array(z.string()),
  backtest_apps: z.array(z.string()),
  architecture: z.enum(['win-x64', 'linux-x64', 'darwin-arm64', 'darwin-x64']),
  vc_runtime: z.string().default('vcredist_x64_2022'),
  engine_protocol: z.string().default('1'),
  created_at: ISODateStringSchema.optional(),
  files_sha256: z.record(z.string()),
}).strict();
export type RuntimeManifest = z.infer<typeof RuntimeManifestSchema>;

/**
 * Validates profile security boundaries:
 * DEMO_VNPY & BACKTEST_VNPY must NOT allow live secrets or unauthorized network.
 */
export function validateEngineProfileSecurity(profile: EngineProfile): { valid: boolean; error?: string } {
  if (profile.mode === 'DEMO_VNPY') {
    if (profile.allow_live_secrets) {
      return { valid: false, error: 'DEMO_VNPY profile is strictly forbidden from accessing live secrets' };
    }
    if (profile.demo_provider === 'PAPER_LOCAL' && profile.allow_network) {
      return { valid: false, error: 'DEMO_VNPY with PAPER_LOCAL is offline and cannot enable network' };
    }
  }
  if (profile.mode === 'BACKTEST_VNPY') {
    if (profile.allow_live_secrets) {
      return { valid: false, error: 'BACKTEST_VNPY profile is strictly forbidden from accessing live secrets' };
    }
  }
  return { valid: true };
}

/**
 * Strips secret fields from gateway config before persistence or export.
 */
export function sanitizeGatewayConfigForExport(
  manifest: VnpyGatewayManifest,
  config: VnpyGatewayConfig,
): VnpyGatewayConfig {
  const secretKeys = new Set(
    manifest.fields.filter((f: VnpyGatewayField) => f.secret).map((f: VnpyGatewayField) => f.key),
  );
  const sanitizedFields: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(config.fields)) {
    if (secretKeys.has(key)) {
      sanitizedFields[key] = typeof value === 'string' && value.length > 4 ? `****${value.slice(-4)}` : '****';
    } else {
      sanitizedFields[key] = value;
    }
  }

  return {
    ...config,
    fields: sanitizedFields,
  };
}
