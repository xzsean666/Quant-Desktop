import * as crypto from 'node:crypto';
import { z } from 'zod';
import { ISODateStringSchema } from '@quant/shared';

export const StrategyArtifactSchema = z.object({
  strategy_id: z.string().min(1),
  name: z.string().min(1),
  class_name: z.string().min(1),
  file_name: z.string().min(1),
  source_code: z.string().min(1),
  source_hash: z.string().min(1),
  parameters: z.record(z.union([z.string(), z.number(), z.boolean()])),
  created_at: ISODateStringSchema,
  author: z.string().default('Quant Desktop User'),
  is_verified: z.boolean().default(false),
  entrypoint: z.string().optional(),
  script_sha256: z.string().optional(),
}).strict();
export type StrategyArtifact = z.infer<typeof StrategyArtifactSchema>;

export class StrategyArtifactService {
  /**
   * Computes SHA-256 hash of the python strategy source code.
   */
  public static computeCodeHash(sourceCode: string): string {
    return crypto.createHash('sha256').update(sourceCode.trim()).digest('hex');
  }

  /**
   * Creates a verified StrategyArtifact from code and parameter definitions.
   */
  public static createArtifact(params: {
    strategy_id: string;
    name: string;
    class_name: string;
    file_name: string;
    source_code: string;
    parameters: Record<string, string | number | boolean>;
    created_at?: string;
  }): StrategyArtifact {
    // Sanitize file_name to prevent path traversal
    const safeFileName = params.file_name.replace(/[^a-zA-Z0-9_.-]/g, '_');
    if (!safeFileName.endsWith('.py')) {
      throw new Error(`Strategy file name must end with .py: ${params.file_name}`);
    }

    const source_hash = StrategyArtifactService.computeCodeHash(params.source_code);

    return StrategyArtifactSchema.parse({
      strategy_id: params.strategy_id,
      name: params.name,
      class_name: params.class_name,
      file_name: safeFileName,
      source_code: params.source_code,
      source_hash,
      parameters: params.parameters,
      created_at: params.created_at || new Date().toISOString(),
      author: 'Quant Desktop User',
      is_verified: true,
      entrypoint: safeFileName,
      script_sha256: source_hash,
    });
  }

  /**
   * Package strategy convenience helper.
   */
  public static packageStrategy(
    strategyId: string,
    className: string,
    sourceCode: string,
    parameters: Record<string, string | number | boolean> = {},
  ): StrategyArtifact {
    return StrategyArtifactService.createArtifact({
      strategy_id: strategyId,
      name: className,
      class_name: className,
      file_name: `strategy_${strategyId}.py`,
      source_code: sourceCode,
      parameters,
    });
  }

  /**
   * Validates artifact integrity against its code hash.
   */
  public static verifyArtifactIntegrity(artifact: StrategyArtifact): boolean {
    const calculatedHash = StrategyArtifactService.computeCodeHash(artifact.source_code);
    return calculatedHash.toLowerCase() === (artifact.source_hash || artifact.script_sha256 || '').toLowerCase();
  }

  public static verifyArtifact(artifact: StrategyArtifact): boolean {
    return StrategyArtifactService.verifyArtifactIntegrity(artifact);
  }
}
