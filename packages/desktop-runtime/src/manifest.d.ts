import { z } from 'zod';
export declare const EngineProfileModeSchema: z.ZodEnum<["DEMO_VNPY", "BACKTEST_VNPY", "LIVE_VNPY"]>;
export type EngineProfileMode = z.infer<typeof EngineProfileModeSchema>;
export declare const DemoProviderSchema: z.ZodEnum<["PAPER_LOCAL", "GATEWAY_SIM"]>;
export type DemoProvider = z.infer<typeof DemoProviderSchema>;
export declare const EngineProfileSchema: z.ZodObject<{
    mode: z.ZodEnum<["DEMO_VNPY", "BACKTEST_VNPY", "LIVE_VNPY"]>;
    demo_provider: z.ZodDefault<z.ZodOptional<z.ZodEnum<["PAPER_LOCAL", "GATEWAY_SIM"]>>>;
    active_gateway_id: z.ZodOptional<z.ZodString>;
    active_config_id: z.ZodOptional<z.ZodString>;
    strategy_id: z.ZodOptional<z.ZodString>;
    run_id: z.ZodOptional<z.ZodString>;
    dataset_id: z.ZodOptional<z.ZodString>;
    allow_network: z.ZodDefault<z.ZodBoolean>;
    allow_live_secrets: z.ZodDefault<z.ZodBoolean>;
}, "strict", z.ZodTypeAny, {
    mode: "DEMO_VNPY" | "BACKTEST_VNPY" | "LIVE_VNPY";
    demo_provider: "PAPER_LOCAL" | "GATEWAY_SIM";
    allow_network: boolean;
    allow_live_secrets: boolean;
    dataset_id?: string | undefined;
    strategy_id?: string | undefined;
    active_gateway_id?: string | undefined;
    active_config_id?: string | undefined;
    run_id?: string | undefined;
}, {
    mode: "DEMO_VNPY" | "BACKTEST_VNPY" | "LIVE_VNPY";
    dataset_id?: string | undefined;
    strategy_id?: string | undefined;
    demo_provider?: "PAPER_LOCAL" | "GATEWAY_SIM" | undefined;
    active_gateway_id?: string | undefined;
    active_config_id?: string | undefined;
    run_id?: string | undefined;
    allow_network?: boolean | undefined;
    allow_live_secrets?: boolean | undefined;
}>;
export type EngineProfile = z.infer<typeof EngineProfileSchema>;
export declare const VnpyGatewayCategorySchema: z.ZodEnum<["trading", "datafeed", "service"]>;
export type VnpyGatewayCategory = z.infer<typeof VnpyGatewayCategorySchema>;
export declare const GatewayFieldTypeSchema: z.ZodEnum<["text", "password", "number", "file", "select"]>;
export type GatewayFieldType = z.infer<typeof GatewayFieldTypeSchema>;
export declare const VnpyGatewayFieldSchema: z.ZodObject<{
    key: z.ZodString;
    label: z.ZodString;
    kind: z.ZodEnum<["text", "password", "number", "file", "select"]>;
    required: z.ZodDefault<z.ZodBoolean>;
    secret: z.ZodDefault<z.ZodBoolean>;
    default_value: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodNumber]>>;
    placeholder: z.ZodOptional<z.ZodString>;
    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        value: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        value: string;
        label: string;
    }, {
        value: string;
        label: string;
    }>, "many">>;
    validation: z.ZodOptional<z.ZodString>;
    allowed_in: z.ZodDefault<z.ZodArray<z.ZodEnum<["DEMO", "LIVE", "BACKTEST"]>, "many">>;
}, "strict", z.ZodTypeAny, {
    label: string;
    key: string;
    kind: "number" | "password" | "text" | "select" | "file";
    required: boolean;
    secret: boolean;
    allowed_in: ("DEMO" | "LIVE" | "BACKTEST")[];
    options?: {
        value: string;
        label: string;
    }[] | undefined;
    validation?: string | undefined;
    placeholder?: string | undefined;
    default_value?: string | number | undefined;
}, {
    label: string;
    key: string;
    kind: "number" | "password" | "text" | "select" | "file";
    options?: {
        value: string;
        label: string;
    }[] | undefined;
    validation?: string | undefined;
    required?: boolean | undefined;
    secret?: boolean | undefined;
    placeholder?: string | undefined;
    default_value?: string | number | undefined;
    allowed_in?: ("DEMO" | "LIVE" | "BACKTEST")[] | undefined;
}>;
export type VnpyGatewayField = z.infer<typeof VnpyGatewayFieldSchema>;
export declare const VnpyGatewayEndpointSchema: z.ZodObject<{
    name: z.ZodString;
    host: z.ZodString;
    port: z.ZodNumber;
    environment: z.ZodEnum<["DEMO", "LIVE", "TEST"]>;
}, "strict", z.ZodTypeAny, {
    name: string;
    port: number;
    host: string;
    environment: "DEMO" | "LIVE" | "TEST";
}, {
    name: string;
    port: number;
    host: string;
    environment: "DEMO" | "LIVE" | "TEST";
}>;
export type VnpyGatewayEndpoint = z.infer<typeof VnpyGatewayEndpointSchema>;
export declare const VnpyGatewayCapabilitiesSchema: z.ZodObject<{
    tick: z.ZodDefault<z.ZodBoolean>;
    historical_bars: z.ZodDefault<z.ZodBoolean>;
    order: z.ZodDefault<z.ZodBoolean>;
    cancel: z.ZodDefault<z.ZodBoolean>;
    account: z.ZodDefault<z.ZodBoolean>;
    positions: z.ZodDefault<z.ZodBoolean>;
    simulated: z.ZodDefault<z.ZodBoolean>;
}, "strict", z.ZodTypeAny, {
    account: boolean;
    tick: boolean;
    order: boolean;
    cancel: boolean;
    positions: boolean;
    simulated: boolean;
    historical_bars: boolean;
}, {
    account?: boolean | undefined;
    tick?: boolean | undefined;
    order?: boolean | undefined;
    cancel?: boolean | undefined;
    positions?: boolean | undefined;
    simulated?: boolean | undefined;
    historical_bars?: boolean | undefined;
}>;
export type VnpyGatewayCapabilities = z.infer<typeof VnpyGatewayCapabilitiesSchema>;
export declare const VnpyGatewayManifestSchema: z.ZodObject<{
    gateway_id: z.ZodString;
    display_name: z.ZodString;
    package_name: z.ZodString;
    package_version: z.ZodString;
    engine_version: z.ZodString;
    category: z.ZodEnum<["trading", "datafeed", "service"]>;
    markets: z.ZodArray<z.ZodString, "many">;
    environments: z.ZodArray<z.ZodEnum<["DEMO", "LIVE", "BACKTEST"]>, "many">;
    fields: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        label: z.ZodString;
        kind: z.ZodEnum<["text", "password", "number", "file", "select"]>;
        required: z.ZodDefault<z.ZodBoolean>;
        secret: z.ZodDefault<z.ZodBoolean>;
        default_value: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodNumber]>>;
        placeholder: z.ZodOptional<z.ZodString>;
        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            value: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            value: string;
            label: string;
        }, {
            value: string;
            label: string;
        }>, "many">>;
        validation: z.ZodOptional<z.ZodString>;
        allowed_in: z.ZodDefault<z.ZodArray<z.ZodEnum<["DEMO", "LIVE", "BACKTEST"]>, "many">>;
    }, "strict", z.ZodTypeAny, {
        label: string;
        key: string;
        kind: "number" | "password" | "text" | "select" | "file";
        required: boolean;
        secret: boolean;
        allowed_in: ("DEMO" | "LIVE" | "BACKTEST")[];
        options?: {
            value: string;
            label: string;
        }[] | undefined;
        validation?: string | undefined;
        placeholder?: string | undefined;
        default_value?: string | number | undefined;
    }, {
        label: string;
        key: string;
        kind: "number" | "password" | "text" | "select" | "file";
        options?: {
            value: string;
            label: string;
        }[] | undefined;
        validation?: string | undefined;
        required?: boolean | undefined;
        secret?: boolean | undefined;
        placeholder?: string | undefined;
        default_value?: string | number | undefined;
        allowed_in?: ("DEMO" | "LIVE" | "BACKTEST")[] | undefined;
    }>, "many">;
    endpoints: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        host: z.ZodString;
        port: z.ZodNumber;
        environment: z.ZodEnum<["DEMO", "LIVE", "TEST"]>;
    }, "strict", z.ZodTypeAny, {
        name: string;
        port: number;
        host: string;
        environment: "DEMO" | "LIVE" | "TEST";
    }, {
        name: string;
        port: number;
        host: string;
        environment: "DEMO" | "LIVE" | "TEST";
    }>, "many">>>;
    capabilities: z.ZodObject<{
        tick: z.ZodDefault<z.ZodBoolean>;
        historical_bars: z.ZodDefault<z.ZodBoolean>;
        order: z.ZodDefault<z.ZodBoolean>;
        cancel: z.ZodDefault<z.ZodBoolean>;
        account: z.ZodDefault<z.ZodBoolean>;
        positions: z.ZodDefault<z.ZodBoolean>;
        simulated: z.ZodDefault<z.ZodBoolean>;
    }, "strict", z.ZodTypeAny, {
        account: boolean;
        tick: boolean;
        order: boolean;
        cancel: boolean;
        positions: boolean;
        simulated: boolean;
        historical_bars: boolean;
    }, {
        account?: boolean | undefined;
        tick?: boolean | undefined;
        order?: boolean | undefined;
        cancel?: boolean | undefined;
        positions?: boolean | undefined;
        simulated?: boolean | undefined;
        historical_bars?: boolean | undefined;
    }>;
    exchange_mapping_version: z.ZodDefault<z.ZodString>;
    timezone: z.ZodDefault<z.ZodString>;
    docs_url: z.ZodDefault<z.ZodString>;
    support_status: z.ZodDefault<z.ZodEnum<["VERIFIED", "CANDIDATE", "UNAVAILABLE"]>>;
}, "strict", z.ZodTypeAny, {
    timezone: string;
    category: "trading" | "service" | "datafeed";
    markets: string[];
    fields: {
        label: string;
        key: string;
        kind: "number" | "password" | "text" | "select" | "file";
        required: boolean;
        secret: boolean;
        allowed_in: ("DEMO" | "LIVE" | "BACKTEST")[];
        options?: {
            value: string;
            label: string;
        }[] | undefined;
        validation?: string | undefined;
        placeholder?: string | undefined;
        default_value?: string | number | undefined;
    }[];
    capabilities: {
        account: boolean;
        tick: boolean;
        order: boolean;
        cancel: boolean;
        positions: boolean;
        simulated: boolean;
        historical_bars: boolean;
    };
    gateway_id: string;
    display_name: string;
    package_name: string;
    package_version: string;
    engine_version: string;
    environments: ("DEMO" | "LIVE" | "BACKTEST")[];
    endpoints: {
        name: string;
        port: number;
        host: string;
        environment: "DEMO" | "LIVE" | "TEST";
    }[];
    exchange_mapping_version: string;
    docs_url: string;
    support_status: "UNAVAILABLE" | "VERIFIED" | "CANDIDATE";
}, {
    category: "trading" | "service" | "datafeed";
    markets: string[];
    fields: {
        label: string;
        key: string;
        kind: "number" | "password" | "text" | "select" | "file";
        options?: {
            value: string;
            label: string;
        }[] | undefined;
        validation?: string | undefined;
        required?: boolean | undefined;
        secret?: boolean | undefined;
        placeholder?: string | undefined;
        default_value?: string | number | undefined;
        allowed_in?: ("DEMO" | "LIVE" | "BACKTEST")[] | undefined;
    }[];
    capabilities: {
        account?: boolean | undefined;
        tick?: boolean | undefined;
        order?: boolean | undefined;
        cancel?: boolean | undefined;
        positions?: boolean | undefined;
        simulated?: boolean | undefined;
        historical_bars?: boolean | undefined;
    };
    gateway_id: string;
    display_name: string;
    package_name: string;
    package_version: string;
    engine_version: string;
    environments: ("DEMO" | "LIVE" | "BACKTEST")[];
    timezone?: string | undefined;
    endpoints?: {
        name: string;
        port: number;
        host: string;
        environment: "DEMO" | "LIVE" | "TEST";
    }[] | undefined;
    exchange_mapping_version?: string | undefined;
    docs_url?: string | undefined;
    support_status?: "UNAVAILABLE" | "VERIFIED" | "CANDIDATE" | undefined;
}>;
export type VnpyGatewayManifest = z.infer<typeof VnpyGatewayManifestSchema>;
export declare const VnpyGatewayConfigSchema: z.ZodObject<{
    config_id: z.ZodString;
    gateway_id: z.ZodString;
    manifest_version: z.ZodString;
    engine_version: z.ZodString;
    environment: z.ZodEnum<["DEMO", "LIVE", "BACKTEST"]>;
    endpoint_name: z.ZodOptional<z.ZodString>;
    fields: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    secret_ref: z.ZodOptional<z.ZodString>;
    account_alias: z.ZodString;
    symbol_mapping_version: z.ZodDefault<z.ZodString>;
    is_active: z.ZodDefault<z.ZodBoolean>;
    created_at: z.ZodString;
    updated_at: z.ZodString;
}, "strict", z.ZodTypeAny, {
    is_active: boolean;
    updated_at: string;
    fields: Record<string, unknown>;
    gateway_id: string;
    created_at: string;
    environment: "DEMO" | "LIVE" | "BACKTEST";
    engine_version: string;
    config_id: string;
    manifest_version: string;
    account_alias: string;
    symbol_mapping_version: string;
    endpoint_name?: string | undefined;
    secret_ref?: string | undefined;
}, {
    updated_at: string;
    fields: Record<string, unknown>;
    gateway_id: string;
    created_at: string;
    environment: "DEMO" | "LIVE" | "BACKTEST";
    engine_version: string;
    config_id: string;
    manifest_version: string;
    account_alias: string;
    is_active?: boolean | undefined;
    endpoint_name?: string | undefined;
    secret_ref?: string | undefined;
    symbol_mapping_version?: string | undefined;
}>;
export type VnpyGatewayConfig = z.infer<typeof VnpyGatewayConfigSchema>;
export declare const GatewayPackageInfoSchema: z.ZodObject<{
    name: z.ZodString;
    version: z.ZodString;
    license: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    version: string;
    name: string;
    license?: string | undefined;
}, {
    version: string;
    name: string;
    license?: string | undefined;
}>;
export declare const RuntimeManifestSchema: z.ZodObject<{
    runtime_id: z.ZodString;
    python_version: z.ZodString;
    vnpy_version: z.ZodString;
    gateway_packages: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        version: z.ZodString;
        license: z.ZodOptional<z.ZodString>;
    }, "strict", z.ZodTypeAny, {
        version: string;
        name: string;
        license?: string | undefined;
    }, {
        version: string;
        name: string;
        license?: string | undefined;
    }>, "many">;
    strategy_apps: z.ZodArray<z.ZodString, "many">;
    backtest_apps: z.ZodArray<z.ZodString, "many">;
    architecture: z.ZodEnum<["win-x64", "linux-x64", "darwin-arm64", "darwin-x64"]>;
    vc_runtime: z.ZodDefault<z.ZodString>;
    engine_protocol: z.ZodDefault<z.ZodString>;
    created_at: z.ZodOptional<z.ZodString>;
    files_sha256: z.ZodRecord<z.ZodString, z.ZodString>;
}, "strict", z.ZodTypeAny, {
    architecture: "win-x64" | "linux-x64" | "darwin-arm64" | "darwin-x64";
    python_version: string;
    runtime_id: string;
    vnpy_version: string;
    gateway_packages: {
        version: string;
        name: string;
        license?: string | undefined;
    }[];
    strategy_apps: string[];
    backtest_apps: string[];
    vc_runtime: string;
    engine_protocol: string;
    files_sha256: Record<string, string>;
    created_at?: string | undefined;
}, {
    architecture: "win-x64" | "linux-x64" | "darwin-arm64" | "darwin-x64";
    python_version: string;
    runtime_id: string;
    vnpy_version: string;
    gateway_packages: {
        version: string;
        name: string;
        license?: string | undefined;
    }[];
    strategy_apps: string[];
    backtest_apps: string[];
    files_sha256: Record<string, string>;
    created_at?: string | undefined;
    vc_runtime?: string | undefined;
    engine_protocol?: string | undefined;
}>;
export type RuntimeManifest = z.infer<typeof RuntimeManifestSchema>;
/**
 * Validates profile security boundaries:
 * DEMO_VNPY & BACKTEST_VNPY must NOT allow live secrets or unauthorized network.
 */
export declare function validateEngineProfileSecurity(profile: EngineProfile): {
    valid: boolean;
    error?: string;
};
/**
 * Strips secret fields from gateway config before persistence or export.
 */
export declare function sanitizeGatewayConfigForExport(manifest: VnpyGatewayManifest, config: VnpyGatewayConfig): VnpyGatewayConfig;
//# sourceMappingURL=manifest.d.ts.map