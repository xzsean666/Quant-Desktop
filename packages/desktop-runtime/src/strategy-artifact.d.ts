import { z } from 'zod';
export declare const StrategyArtifactSchema: z.ZodObject<{
    strategy_id: z.ZodString;
    name: z.ZodString;
    class_name: z.ZodString;
    file_name: z.ZodString;
    source_code: z.ZodString;
    source_hash: z.ZodString;
    parameters: z.ZodRecord<z.ZodString, z.ZodUnion<[z.ZodString, z.ZodNumber, z.ZodBoolean]>>;
    created_at: z.ZodString;
    author: z.ZodDefault<z.ZodString>;
    is_verified: z.ZodDefault<z.ZodBoolean>;
}, "strict", z.ZodTypeAny, {
    name: string;
    strategy_id: string;
    created_at: string;
    author: string;
    class_name: string;
    parameters: Record<string, string | number | boolean>;
    file_name: string;
    source_code: string;
    source_hash: string;
    is_verified: boolean;
}, {
    name: string;
    strategy_id: string;
    created_at: string;
    class_name: string;
    parameters: Record<string, string | number | boolean>;
    file_name: string;
    source_code: string;
    source_hash: string;
    author?: string | undefined;
    is_verified?: boolean | undefined;
}>;
export type StrategyArtifact = z.infer<typeof StrategyArtifactSchema>;
export declare class StrategyArtifactService {
    /**
     * Computes SHA-256 hash of the python strategy source code.
     */
    static computeCodeHash(sourceCode: string): string;
    /**
     * Creates a verified StrategyArtifact from code and parameter definitions.
     */
    static createArtifact(params: {
        strategy_id: string;
        name: string;
        class_name: string;
        file_name: string;
        source_code: string;
        parameters: Record<string, string | number | boolean>;
        created_at?: string;
    }): StrategyArtifact;
    /**
     * Validates artifact integrity against its code hash.
     */
    static verifyArtifactIntegrity(artifact: StrategyArtifact): boolean;
}
//# sourceMappingURL=strategy-artifact.d.ts.map