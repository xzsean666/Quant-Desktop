import { z } from 'zod';
export declare const ENGINE_PROTOCOL_VERSION = "1.0.0";
export declare const EngineCommandTypeSchema: z.ZodEnum<["hello", "health", "probe_gateway", "connect", "disconnect", "start_strategy", "stop_strategy", "run_backtest", "subscribe", "shutdown"]>;
export type EngineCommandType = z.infer<typeof EngineCommandTypeSchema>;
export declare const EngineCommandSchema: z.ZodObject<{
    request_id: z.ZodString;
    command: z.ZodEnum<["hello", "health", "probe_gateway", "connect", "disconnect", "start_strategy", "stop_strategy", "run_backtest", "subscribe", "shutdown"]>;
    timestamp: z.ZodString;
    payload: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strict", z.ZodTypeAny, {
    timestamp: string;
    request_id: string;
    command: "hello" | "health" | "probe_gateway" | "connect" | "disconnect" | "start_strategy" | "stop_strategy" | "run_backtest" | "subscribe" | "shutdown";
    payload: Record<string, unknown>;
}, {
    timestamp: string;
    request_id: string;
    command: "hello" | "health" | "probe_gateway" | "connect" | "disconnect" | "start_strategy" | "stop_strategy" | "run_backtest" | "subscribe" | "shutdown";
    payload?: Record<string, unknown> | undefined;
}>;
export type EngineCommand = z.infer<typeof EngineCommandSchema>;
export declare const HealthCommandPayloadSchema: z.ZodObject<{}, "strict", z.ZodTypeAny, {}, {}>;
export declare const ProbeGatewayPayloadSchema: z.ZodObject<{
    gateway_id: z.ZodString;
    environment: z.ZodEnum<["DEMO", "LIVE", "TEST"]>;
    endpoint_name: z.ZodOptional<z.ZodString>;
    fields: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, "strict", z.ZodTypeAny, {
    fields: Record<string, unknown>;
    gateway_id: string;
    environment: "DEMO" | "LIVE" | "TEST";
    endpoint_name?: string | undefined;
}, {
    fields: Record<string, unknown>;
    gateway_id: string;
    environment: "DEMO" | "LIVE" | "TEST";
    endpoint_name?: string | undefined;
}>;
export declare const ConnectCommandPayloadSchema: z.ZodObject<{
    profile: z.ZodObject<{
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
    config: z.ZodObject<{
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
    resolved_secrets: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
}, "strict", z.ZodTypeAny, {
    config: {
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
    };
    profile: {
        mode: "DEMO_VNPY" | "BACKTEST_VNPY" | "LIVE_VNPY";
        demo_provider: "PAPER_LOCAL" | "GATEWAY_SIM";
        allow_network: boolean;
        allow_live_secrets: boolean;
        dataset_id?: string | undefined;
        strategy_id?: string | undefined;
        active_gateway_id?: string | undefined;
        active_config_id?: string | undefined;
        run_id?: string | undefined;
    };
    resolved_secrets?: Record<string, string> | undefined;
}, {
    config: {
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
    };
    profile: {
        mode: "DEMO_VNPY" | "BACKTEST_VNPY" | "LIVE_VNPY";
        dataset_id?: string | undefined;
        strategy_id?: string | undefined;
        demo_provider?: "PAPER_LOCAL" | "GATEWAY_SIM" | undefined;
        active_gateway_id?: string | undefined;
        active_config_id?: string | undefined;
        run_id?: string | undefined;
        allow_network?: boolean | undefined;
        allow_live_secrets?: boolean | undefined;
    };
    resolved_secrets?: Record<string, string> | undefined;
}>;
export declare const DisconnectCommandPayloadSchema: z.ZodObject<{
    gateway_id: z.ZodString;
    config_id: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    gateway_id: string;
    config_id?: string | undefined;
}, {
    gateway_id: string;
    config_id?: string | undefined;
}>;
export declare const StartStrategyPayloadSchema: z.ZodObject<{
    strategy_id: z.ZodString;
    run_id: z.ZodString;
    class_name: z.ZodString;
    script_content: z.ZodString;
    parameters: z.ZodRecord<z.ZodString, z.ZodUnion<[z.ZodString, z.ZodNumber, z.ZodBoolean]>>;
    gateway_config_id: z.ZodOptional<z.ZodString>;
    mode: z.ZodEnum<["DEMO", "DRY_RUN", "LIVE"]>;
}, "strict", z.ZodTypeAny, {
    strategy_id: string;
    mode: "DEMO" | "DRY_RUN" | "LIVE";
    class_name: string;
    parameters: Record<string, string | number | boolean>;
    run_id: string;
    script_content: string;
    gateway_config_id?: string | undefined;
}, {
    strategy_id: string;
    mode: "DEMO" | "DRY_RUN" | "LIVE";
    class_name: string;
    parameters: Record<string, string | number | boolean>;
    run_id: string;
    script_content: string;
    gateway_config_id?: string | undefined;
}>;
export declare const StopStrategyPayloadSchema: z.ZodObject<{
    strategy_id: z.ZodString;
    run_id: z.ZodString;
}, "strict", z.ZodTypeAny, {
    strategy_id: string;
    run_id: string;
}, {
    strategy_id: string;
    run_id: string;
}>;
export declare const RunBacktestPayloadSchema: z.ZodObject<{
    strategy_id: z.ZodString;
    class_name: z.ZodString;
    script_content: z.ZodString;
    parameters: z.ZodRecord<z.ZodString, z.ZodUnion<[z.ZodString, z.ZodNumber, z.ZodBoolean]>>;
    symbol: z.ZodString;
    exchange: z.ZodString;
    start_date: z.ZodString;
    end_date: z.ZodString;
    interval: z.ZodDefault<z.ZodString>;
    rate: z.ZodDefault<z.ZodNumber>;
    slippage: z.ZodDefault<z.ZodNumber>;
    size: z.ZodDefault<z.ZodNumber>;
    capital: z.ZodDefault<z.ZodNumber>;
    dataset_id: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    symbol: string;
    exchange: string;
    interval: string;
    strategy_id: string;
    class_name: string;
    parameters: Record<string, string | number | boolean>;
    script_content: string;
    start_date: string;
    end_date: string;
    rate: number;
    slippage: number;
    size: number;
    capital: number;
    dataset_id?: string | undefined;
}, {
    symbol: string;
    exchange: string;
    strategy_id: string;
    class_name: string;
    parameters: Record<string, string | number | boolean>;
    script_content: string;
    start_date: string;
    end_date: string;
    dataset_id?: string | undefined;
    interval?: string | undefined;
    rate?: number | undefined;
    slippage?: number | undefined;
    size?: number | undefined;
    capital?: number | undefined;
}>;
export declare const SubscribePayloadSchema: z.ZodObject<{
    symbol: z.ZodString;
    exchange: z.ZodString;
    gateway_id: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    symbol: string;
    exchange: string;
    gateway_id?: string | undefined;
}, {
    symbol: string;
    exchange: string;
    gateway_id?: string | undefined;
}>;
export declare const ShutdownPayloadSchema: z.ZodObject<{
    timeout_ms: z.ZodDefault<z.ZodNumber>;
    reason: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    timeout_ms: number;
    reason?: string | undefined;
}, {
    reason?: string | undefined;
    timeout_ms?: number | undefined;
}>;
export declare const EngineMessageTypeSchema: z.ZodEnum<["hello", "health_response", "probe_result", "connect_response", "disconnect_response", "start_strategy_response", "stop_strategy_response", "run_backtest_response", "tick", "bar", "order", "trade", "position", "account", "log", "error"]>;
export type EngineMessageType = z.infer<typeof EngineMessageTypeSchema>;
export declare const EngineMessageSchema: z.ZodObject<{
    type: z.ZodEnum<["hello", "health_response", "probe_result", "connect_response", "disconnect_response", "start_strategy_response", "stop_strategy_response", "run_backtest_response", "tick", "bar", "order", "trade", "position", "account", "log", "error"]>;
    protocol_version: z.ZodDefault<z.ZodString>;
    occurred_at: z.ZodString;
    request_id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    event_id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    mode: z.ZodDefault<z.ZodEnum<["DEMO", "DRY_RUN", "LIVE", "NONE"]>>;
    payload: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, "strict", z.ZodTypeAny, {
    type: "account" | "tick" | "order" | "hello" | "health_response" | "probe_result" | "connect_response" | "disconnect_response" | "start_strategy_response" | "stop_strategy_response" | "run_backtest_response" | "bar" | "trade" | "position" | "log" | "error";
    mode: "DEMO" | "DRY_RUN" | "LIVE" | "NONE";
    occurred_at: string;
    payload: Record<string, unknown>;
    protocol_version: string;
    event_id?: string | null | undefined;
    request_id?: string | null | undefined;
}, {
    type: "account" | "tick" | "order" | "hello" | "health_response" | "probe_result" | "connect_response" | "disconnect_response" | "start_strategy_response" | "stop_strategy_response" | "run_backtest_response" | "bar" | "trade" | "position" | "log" | "error";
    occurred_at: string;
    payload: Record<string, unknown>;
    mode?: "DEMO" | "DRY_RUN" | "LIVE" | "NONE" | undefined;
    event_id?: string | null | undefined;
    request_id?: string | null | undefined;
    protocol_version?: string | undefined;
}>;
export type EngineMessage = z.infer<typeof EngineMessageSchema>;
export declare const HelloPayloadSchema: z.ZodObject<{
    protocol_version: z.ZodString;
    runtime_id: z.ZodString;
    python_version: z.ZodString;
    vnpy_version: z.ZodString;
    gateway_ids: z.ZodArray<z.ZodString, "many">;
    strategy_apps: z.ZodArray<z.ZodString, "many">;
    backtest_apps: z.ZodArray<z.ZodString, "many">;
    capabilities: z.ZodRecord<z.ZodString, z.ZodBoolean>;
}, "strict", z.ZodTypeAny, {
    capabilities: Record<string, boolean>;
    python_version: string;
    runtime_id: string;
    vnpy_version: string;
    strategy_apps: string[];
    backtest_apps: string[];
    protocol_version: string;
    gateway_ids: string[];
}, {
    capabilities: Record<string, boolean>;
    python_version: string;
    runtime_id: string;
    vnpy_version: string;
    strategy_apps: string[];
    backtest_apps: string[];
    protocol_version: string;
    gateway_ids: string[];
}>;
export declare const HealthResponsePayloadSchema: z.ZodObject<{
    ok: z.ZodBoolean;
    runtime_id: z.ZodString;
    python_version: z.ZodString;
    vnpy_version: z.ZodString;
    gateways: z.ZodArray<z.ZodObject<{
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
    }>, "many">;
    paper_account_ready: z.ZodBoolean;
    backtester_ready: z.ZodBoolean;
    errors: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strict", z.ZodTypeAny, {
    python_version: string;
    runtime_id: string;
    vnpy_version: string;
    ok: boolean;
    gateways: {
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
    }[];
    paper_account_ready: boolean;
    backtester_ready: boolean;
    errors?: string[] | undefined;
}, {
    python_version: string;
    runtime_id: string;
    vnpy_version: string;
    ok: boolean;
    gateways: {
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
    }[];
    paper_account_ready: boolean;
    backtester_ready: boolean;
    errors?: string[] | undefined;
}>;
export declare const ProbeResultPayloadSchema: z.ZodObject<{
    gateway_id: z.ZodString;
    ok: z.ZodBoolean;
    overall_status: z.ZodEnum<["CONNECTED", "DEGRADED", "FAILED"]>;
    channels: z.ZodObject<{
        transport: z.ZodObject<{
            state: z.ZodString;
            latency_ms: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            state: string;
            latency_ms: number;
        }, {
            state: string;
            latency_ms: number;
        }>;
        market_data: z.ZodObject<{
            state: z.ZodString;
            latency_ms: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            state: string;
            latency_ms: number;
        }, {
            state: string;
            latency_ms: number;
        }>;
        trading: z.ZodObject<{
            state: z.ZodString;
            latency_ms: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            state: string;
            latency_ms: number;
        }, {
            state: string;
            latency_ms: number;
        }>;
        account: z.ZodObject<{
            state: z.ZodString;
            latency_ms: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            state: string;
            latency_ms: number;
        }, {
            state: string;
            latency_ms: number;
        }>;
    }, "strip", z.ZodTypeAny, {
        transport: {
            state: string;
            latency_ms: number;
        };
        market_data: {
            state: string;
            latency_ms: number;
        };
        trading: {
            state: string;
            latency_ms: number;
        };
        account: {
            state: string;
            latency_ms: number;
        };
    }, {
        transport: {
            state: string;
            latency_ms: number;
        };
        market_data: {
            state: string;
            latency_ms: number;
        };
        trading: {
            state: string;
            latency_ms: number;
        };
        account: {
            state: string;
            latency_ms: number;
        };
    }>;
    latency_ms: z.ZodNumber;
    redacted_account_id: z.ZodOptional<z.ZodString>;
    diagnostics: z.ZodOptional<z.ZodArray<z.ZodObject<{
        level: z.ZodEnum<["INFO", "WARN", "ERROR"]>;
        message: z.ZodString;
        timestamp: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        message: string;
        timestamp: string;
        level: "ERROR" | "INFO" | "WARN";
    }, {
        message: string;
        timestamp: string;
        level: "ERROR" | "INFO" | "WARN";
    }>, "many">>;
}, "strict", z.ZodTypeAny, {
    latency_ms: number;
    gateway_id: string;
    overall_status: "CONNECTED" | "DEGRADED" | "FAILED";
    channels: {
        transport: {
            state: string;
            latency_ms: number;
        };
        market_data: {
            state: string;
            latency_ms: number;
        };
        trading: {
            state: string;
            latency_ms: number;
        };
        account: {
            state: string;
            latency_ms: number;
        };
    };
    ok: boolean;
    redacted_account_id?: string | undefined;
    diagnostics?: {
        message: string;
        timestamp: string;
        level: "ERROR" | "INFO" | "WARN";
    }[] | undefined;
}, {
    latency_ms: number;
    gateway_id: string;
    overall_status: "CONNECTED" | "DEGRADED" | "FAILED";
    channels: {
        transport: {
            state: string;
            latency_ms: number;
        };
        market_data: {
            state: string;
            latency_ms: number;
        };
        trading: {
            state: string;
            latency_ms: number;
        };
        account: {
            state: string;
            latency_ms: number;
        };
    };
    ok: boolean;
    redacted_account_id?: string | undefined;
    diagnostics?: {
        message: string;
        timestamp: string;
        level: "ERROR" | "INFO" | "WARN";
    }[] | undefined;
}>;
export declare const BacktestResultPayloadSchema: z.ZodObject<{
    strategy_id: z.ZodString;
    total_trades: z.ZodNumber;
    winning_trades: z.ZodNumber;
    losing_trades: z.ZodNumber;
    win_rate: z.ZodNumber;
    total_return: z.ZodNumber;
    annual_return: z.ZodNumber;
    sharpe_ratio: z.ZodNumber;
    max_drawdown: z.ZodNumber;
    total_commission: z.ZodNumber;
    capital: z.ZodNumber;
    end_balance: z.ZodNumber;
    pnl_series: z.ZodArray<z.ZodObject<{
        date: z.ZodString;
        balance: z.ZodNumber;
        drawdown: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        balance: number;
        drawdown: number;
        date: string;
    }, {
        balance: number;
        drawdown: number;
        date: string;
    }>, "many">;
    trades: z.ZodArray<z.ZodObject<{
        trade_id: z.ZodString;
        symbol: z.ZodString;
        direction: z.ZodString;
        offset: z.ZodString;
        price: z.ZodNumber;
        volume: z.ZodNumber;
        time: z.ZodString;
        pnl: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        symbol: string;
        price: number;
        volume: number;
        offset: string;
        trade_id: string;
        direction: string;
        time: string;
        pnl?: number | undefined;
    }, {
        symbol: string;
        price: number;
        volume: number;
        offset: string;
        trade_id: string;
        direction: string;
        time: string;
        pnl?: number | undefined;
    }>, "many">;
}, "strict", z.ZodTypeAny, {
    strategy_id: string;
    max_drawdown: number;
    total_trades: number;
    total_return: number;
    sharpe_ratio: number;
    winning_trades: number;
    losing_trades: number;
    win_rate: number;
    trades: {
        symbol: string;
        price: number;
        volume: number;
        offset: string;
        trade_id: string;
        direction: string;
        time: string;
        pnl?: number | undefined;
    }[];
    capital: number;
    annual_return: number;
    total_commission: number;
    end_balance: number;
    pnl_series: {
        balance: number;
        drawdown: number;
        date: string;
    }[];
}, {
    strategy_id: string;
    max_drawdown: number;
    total_trades: number;
    total_return: number;
    sharpe_ratio: number;
    winning_trades: number;
    losing_trades: number;
    win_rate: number;
    trades: {
        symbol: string;
        price: number;
        volume: number;
        offset: string;
        trade_id: string;
        direction: string;
        time: string;
        pnl?: number | undefined;
    }[];
    capital: number;
    annual_return: number;
    total_commission: number;
    end_balance: number;
    pnl_series: {
        balance: number;
        drawdown: number;
        date: string;
    }[];
}>;
/**
 * Format an engine command to a newline-terminated JSONL string.
 */
export declare function formatCommand(command: EngineCommand): string;
/**
 * Parse an incoming JSONL line from engine stdout.
 */
export declare function parseEngineMessage(line: string): EngineMessage;
//# sourceMappingURL=ipc.d.ts.map