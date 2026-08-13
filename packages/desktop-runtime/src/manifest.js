"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuntimeManifestSchema = exports.GatewayPackageInfoSchema = exports.VnpyGatewayConfigSchema = exports.VnpyGatewayManifestSchema = exports.VnpyGatewayCapabilitiesSchema = exports.VnpyGatewayEndpointSchema = exports.VnpyGatewayFieldSchema = exports.GatewayFieldTypeSchema = exports.VnpyGatewayCategorySchema = exports.EngineProfileSchema = exports.DemoProviderSchema = exports.EngineProfileModeSchema = void 0;
exports.validateEngineProfileSecurity = validateEngineProfileSecurity;
exports.sanitizeGatewayConfigForExport = sanitizeGatewayConfigForExport;
const zod_1 = require("zod");
const shared_1 = require("@quant/shared");
// Supported Engine Profiles
exports.EngineProfileModeSchema = zod_1.z.enum([
    'DEMO_VNPY',
    'BACKTEST_VNPY',
    'LIVE_VNPY',
]);
exports.DemoProviderSchema = zod_1.z.enum(['PAPER_LOCAL', 'GATEWAY_SIM']);
exports.EngineProfileSchema = zod_1.z.object({
    mode: exports.EngineProfileModeSchema,
    demo_provider: exports.DemoProviderSchema.optional().default('PAPER_LOCAL'),
    active_gateway_id: zod_1.z.string().optional(),
    active_config_id: zod_1.z.string().optional(),
    strategy_id: zod_1.z.string().optional(),
    run_id: zod_1.z.string().optional(),
    dataset_id: zod_1.z.string().optional(),
    allow_network: zod_1.z.boolean().default(false),
    allow_live_secrets: zod_1.z.boolean().default(false),
}).strict();
// Gateway Manifest definitions
exports.VnpyGatewayCategorySchema = zod_1.z.enum([
    'trading',
    'datafeed',
    'service',
]);
exports.GatewayFieldTypeSchema = zod_1.z.enum([
    'text',
    'password',
    'number',
    'file',
    'select',
]);
exports.VnpyGatewayFieldSchema = zod_1.z.object({
    key: zod_1.z.string().min(1),
    label: zod_1.z.string().min(1),
    kind: exports.GatewayFieldTypeSchema,
    required: zod_1.z.boolean().default(true),
    secret: zod_1.z.boolean().default(false),
    default_value: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]).optional(),
    placeholder: zod_1.z.string().optional(),
    options: zod_1.z.array(zod_1.z.object({ label: zod_1.z.string(), value: zod_1.z.string() })).optional(),
    validation: zod_1.z.string().optional(),
    allowed_in: zod_1.z.array(zod_1.z.enum(['DEMO', 'LIVE', 'BACKTEST'])).default(['DEMO', 'LIVE']),
}).strict();
exports.VnpyGatewayEndpointSchema = zod_1.z.object({
    name: zod_1.z.string().min(1),
    host: zod_1.z.string().min(1),
    port: zod_1.z.number().int().positive(),
    environment: zod_1.z.enum(['DEMO', 'LIVE', 'TEST']),
}).strict();
exports.VnpyGatewayCapabilitiesSchema = zod_1.z.object({
    tick: zod_1.z.boolean().default(false),
    historical_bars: zod_1.z.boolean().default(false),
    order: zod_1.z.boolean().default(false),
    cancel: zod_1.z.boolean().default(false),
    account: zod_1.z.boolean().default(false),
    positions: zod_1.z.boolean().default(false),
    simulated: zod_1.z.boolean().default(false),
}).strict();
exports.VnpyGatewayManifestSchema = zod_1.z.object({
    gateway_id: zod_1.z.string().min(1),
    display_name: zod_1.z.string().min(1),
    package_name: zod_1.z.string().min(1),
    package_version: zod_1.z.string().min(1),
    engine_version: zod_1.z.string().min(1),
    category: exports.VnpyGatewayCategorySchema,
    markets: zod_1.z.array(zod_1.z.string()).min(1),
    environments: zod_1.z.array(zod_1.z.enum(['DEMO', 'LIVE', 'BACKTEST'])).min(1),
    fields: zod_1.z.array(exports.VnpyGatewayFieldSchema),
    endpoints: zod_1.z.array(exports.VnpyGatewayEndpointSchema).optional().default([]),
    capabilities: exports.VnpyGatewayCapabilitiesSchema,
    exchange_mapping_version: zod_1.z.string().default('1.0.0'),
    timezone: zod_1.z.string().default('Asia/Shanghai'),
    docs_url: zod_1.z.string().default(''),
    support_status: zod_1.z.enum(['VERIFIED', 'CANDIDATE', 'UNAVAILABLE']).default('VERIFIED'),
}).strict();
// Gateway Configuration Schema
exports.VnpyGatewayConfigSchema = zod_1.z.object({
    config_id: zod_1.z.string().min(1),
    gateway_id: zod_1.z.string().min(1),
    manifest_version: zod_1.z.string().min(1),
    engine_version: zod_1.z.string().min(1),
    environment: zod_1.z.enum(['DEMO', 'LIVE', 'BACKTEST']),
    endpoint_name: zod_1.z.string().optional(),
    fields: zod_1.z.record(zod_1.z.unknown()),
    secret_ref: zod_1.z.string().optional(),
    account_alias: zod_1.z.string().min(1),
    symbol_mapping_version: zod_1.z.string().default('1.0.0'),
    is_active: zod_1.z.boolean().default(false),
    created_at: shared_1.ISODateStringSchema,
    updated_at: shared_1.ISODateStringSchema,
}).strict();
// Python Runtime Manifest Schema
exports.GatewayPackageInfoSchema = zod_1.z.object({
    name: zod_1.z.string().min(1),
    version: zod_1.z.string().min(1),
    license: zod_1.z.string().optional(),
}).strict();
exports.RuntimeManifestSchema = zod_1.z.object({
    runtime_id: zod_1.z.string().min(1),
    python_version: zod_1.z.string().min(1),
    vnpy_version: zod_1.z.string().min(1),
    gateway_packages: zod_1.z.array(exports.GatewayPackageInfoSchema),
    strategy_apps: zod_1.z.array(zod_1.z.string()),
    backtest_apps: zod_1.z.array(zod_1.z.string()),
    architecture: zod_1.z.enum(['win-x64', 'linux-x64', 'darwin-arm64', 'darwin-x64']),
    vc_runtime: zod_1.z.string().default('vcredist_x64_2022'),
    engine_protocol: zod_1.z.string().default('1'),
    created_at: shared_1.ISODateStringSchema.optional(),
    files_sha256: zod_1.z.record(zod_1.z.string()),
}).strict();
/**
 * Validates profile security boundaries:
 * DEMO_VNPY & BACKTEST_VNPY must NOT allow live secrets or unauthorized network.
 */
function validateEngineProfileSecurity(profile) {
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
function sanitizeGatewayConfigForExport(manifest, config) {
    const secretKeys = new Set(manifest.fields.filter((f) => f.secret).map((f) => f.key));
    const sanitizedFields = {};
    for (const [key, value] of Object.entries(config.fields)) {
        if (secretKeys.has(key)) {
            sanitizedFields[key] = typeof value === 'string' && value.length > 4 ? `****${value.slice(-4)}` : '****';
        }
        else {
            sanitizedFields[key] = value;
        }
    }
    return {
        ...config,
        fields: sanitizedFields,
    };
}
