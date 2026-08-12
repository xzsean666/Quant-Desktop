import { z } from 'zod';
import { ISODateStringSchema } from '@quant/shared';
import { ConnectionStateSchema, SubChannelHealthSchema } from './contracts';

export const GatewayCategorySchema = z.enum([
  'futures',
  'securities',
  'options',
  'overseas',
  'data',
  'service',
]);
export type GatewayCategory = z.infer<typeof GatewayCategorySchema>;

export const FieldKindSchema = z.enum(['text', 'password', 'number', 'select', 'file']);
export type FieldKind = z.infer<typeof FieldKindSchema>;

export const SelectOptionSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
}).strict();
export type SelectOption = z.infer<typeof SelectOptionSchema>;

export const GatewayFieldDefinitionSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  kind: FieldKindSchema,
  required: z.boolean().default(true),
  secret: z.boolean().default(false),
  placeholder: z.string().optional(),
  options: z.array(SelectOptionSchema).optional(),
  validation: z.string().optional(),
}).strict();
export type GatewayFieldDefinition = z.infer<typeof GatewayFieldDefinitionSchema>;

export const GatewayCapabilitiesSchema = z.object({
  tick: z.boolean().default(false),
  historicalBars: z.boolean().default(false),
  order: z.boolean().default(false),
  cancel: z.boolean().default(false),
  account: z.boolean().default(false),
  positions: z.boolean().default(false),
  simulated: z.boolean().default(false),
}).strict();
export type GatewayCapabilities = z.infer<typeof GatewayCapabilitiesSchema>;

export const GatewayPresetSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  config: z.record(z.unknown()),
}).strict();
export type GatewayPreset = z.infer<typeof GatewayPresetSchema>;

export const GatewayManifestSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1),
  category: GatewayCategorySchema,
  markets: z.array(z.string()).min(1),
  packageName: z.string().min(1),
  packageVersionRange: z.string().min(1),
  fields: z.array(GatewayFieldDefinitionSchema),
  capabilities: GatewayCapabilitiesSchema,
  presets: z.array(GatewayPresetSchema).optional(),
  timezone: z.string().min(1).default('Asia/Shanghai'),
  docsUrl: z.string().url(),
}).strict();
export type GatewayManifest = z.infer<typeof GatewayManifestSchema>;

export const DiagnosticMessageSchema = z.object({
  level: z.enum(['INFO', 'WARN', 'ERROR']),
  message: z.string().min(1),
  timestamp: ISODateStringSchema,
}).strict();
export type DiagnosticMessage = z.infer<typeof DiagnosticMessageSchema>;

export const CapabilityProbeResultSchema = z.object({
  gateway_id: z.string().min(1),
  overall_status: ConnectionStateSchema,
  channels: SubChannelHealthSchema,
  latency_ms: z.number().int().nonnegative(),
  redacted_account_id: z.string().optional(),
  detected_capabilities: GatewayCapabilitiesSchema,
  probed_at: ISODateStringSchema,
  diagnostics: z.array(DiagnosticMessageSchema).optional(),
}).strict();
export type CapabilityProbeResult = z.infer<typeof CapabilityProbeResultSchema>;

/**
 * Strips or redacts any field marked secret: true in the manifest.
 */
export function redactConfigSecrets(
  manifest: GatewayManifest,
  config: Record<string, unknown>,
): Record<string, unknown> {
  const secretKeys = new Set(
    manifest.fields.filter((f) => f.secret).map((f) => f.key),
  );
  const result: Record<string, unknown> = {};

  for (const [k, v] of Object.entries(config)) {
    if (secretKeys.has(k)) {
      if (typeof v === 'string' && v.length > 0) {
        result[k] = v.length > 4 ? `****${v.slice(-4)}` : '****';
      } else {
        result[k] = '********';
      }
    } else {
      result[k] = v;
    }
  }

  return result;
}

/**
 * Validates a configuration object against a GatewayManifest's field definitions.
 * Throws AppError or Zod validation errors if requirements/types fail.
 */
export function validateGatewayConfig(
  manifest: GatewayManifest,
  config: Record<string, unknown>,
): { valid: boolean; errors: Array<{ field: string; message: string }> } {
  const errors: Array<{ field: string; message: string }> = [];
  const knownKeys = new Set(manifest.fields.map((f) => f.key));

  // Check unknown fields
  for (const key of Object.keys(config)) {
    if (!knownKeys.has(key)) {
      errors.push({ field: key, message: `Unknown field '${key}' for gateway '${manifest.id}'` });
    }
  }

  // Check required and kinds
  for (const field of manifest.fields) {
    const val = config[field.key];
    if (field.required && (val === undefined || val === null || val === '')) {
      errors.push({ field: field.key, message: `Field '${field.label}' is required` });
      continue;
    }

    if (val !== undefined && val !== null && val !== '') {
      if (field.kind === 'number' && typeof val !== 'number') {
        errors.push({ field: field.key, message: `Field '${field.label}' must be a number` });
      }
      if ((field.kind === 'text' || field.kind === 'password' || field.kind === 'file') && typeof val !== 'string') {
        errors.push({ field: field.key, message: `Field '${field.label}' must be a string` });
      }
      if (field.kind === 'select' && field.options) {
        const allowed = field.options.map((o) => o.value);
        if (!allowed.includes(String(val))) {
          errors.push({
            field: field.key,
            message: `Field '${field.label}' must be one of: ${allowed.join(', ')}`,
          });
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
