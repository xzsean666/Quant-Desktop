import { GatewayManifest, validateGatewayConfig } from '../domain/manifest';
import { maskSecretValue } from '../ports/secret-vault.port';
import { AppError, ErrorCodes } from '@quant/shared';

export interface FormSplitResult {
  publicConfig: Record<string, unknown>;
  secrets: Record<string, string>;
  maskedSummary: Record<string, unknown>;
}

export class ManifestFormService {
  public static processFormSubmission(
    manifest: GatewayManifest,
    formData: Record<string, unknown>,
  ): FormSplitResult {
    const validation = validateGatewayConfig(manifest, formData);
    if (!validation.valid) {
      throw new AppError(
        ErrorCodes.INVALID_FORM_DATA,
        `Validation failed: ${validation.errors.map((e) => `${e.field}: ${e.message}`).join('; ')}`,
        undefined,
        400,
      );
    }

    const secretKeys = new Set(
      manifest.fields.filter((f) => f.secret).map((f) => f.key),
    );

    const publicConfig: Record<string, unknown> = {};
    const secrets: Record<string, string> = {};
    const maskedSummary: Record<string, unknown> = {};

    for (const [k, v] of Object.entries(formData)) {
      if (secretKeys.has(k)) {
        if (typeof v === 'string') {
          secrets[k] = v;
          maskedSummary[k] = maskSecretValue(v);
        }
      } else {
        publicConfig[k] = v;
        maskedSummary[k] = v;
      }
    }

    return {
      publicConfig,
      secrets,
      maskedSummary,
    };
  }
}
