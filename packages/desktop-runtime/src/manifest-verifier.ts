import * as fs from 'node:fs';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import { RuntimeManifest, RuntimeManifestSchema } from './manifest';

export interface VerificationResult {
  valid: boolean;
  runtime_id: string;
  checked_files_count: number;
  missing_files: string[];
  mismatched_files: Array<{ file: string; expected_sha256: string; actual_sha256: string }>;
  error?: string;
}

export class ManifestVerifier {
  /**
   * Calculates the SHA-256 hex digest of a file.
   */
  public static hashFile(filePath: string): string {
    const fileBuffer = fs.readFileSync(filePath);
    const hashSum = crypto.createHash('sha256');
    hashSum.update(fileBuffer);
    return hashSum.digest('hex');
  }

  /**
   * Reads and parses a RuntimeManifest from a json file.
   */
  public static loadManifest(manifestPath: string): RuntimeManifest {
    if (!fs.existsSync(manifestPath)) {
      throw new Error(`Runtime manifest not found at: ${manifestPath}`);
    }
    const content = fs.readFileSync(manifestPath, 'utf8');
    const raw = JSON.parse(content);
    return RuntimeManifestSchema.parse(raw);
  }

  /**
   * Verifies all files specified in the manifest against the runtime root directory.
   */
  public static verifyRuntimeDirectory(runtimeRootDir: string, manifest: RuntimeManifest): VerificationResult {
    if (!fs.existsSync(runtimeRootDir)) {
      return {
        valid: false,
        runtime_id: manifest.runtime_id,
        checked_files_count: 0,
        missing_files: [runtimeRootDir],
        mismatched_files: [],
        error: `Runtime directory does not exist: ${runtimeRootDir}`,
      };
    }

    const missing_files: string[] = [];
    const mismatched_files: Array<{ file: string; expected_sha256: string; actual_sha256: string }> = [];
    let checked_files_count = 0;

    for (const [relPath, expectedHashRaw] of Object.entries(manifest.files_sha256)) {
      checked_files_count++;
      const expectedHash = String(expectedHashRaw);
      const fullPath = path.join(runtimeRootDir, relPath);

      if (!fs.existsSync(fullPath)) {
        missing_files.push(relPath);
        continue;
      }

      try {
        const actualHash = ManifestVerifier.hashFile(fullPath);
        if (actualHash.toLowerCase() !== expectedHash.toLowerCase()) {
          mismatched_files.push({
            file: relPath,
            expected_sha256: expectedHash,
            actual_sha256: actualHash,
          });
        }
      } catch (err) {
        missing_files.push(`${relPath} (read error: ${err instanceof Error ? err.message : String(err)})`);
      }
    }

    const valid = missing_files.length === 0 && mismatched_files.length === 0;
    return {
      valid,
      runtime_id: manifest.runtime_id,
      checked_files_count,
      missing_files,
      mismatched_files,
      error: valid ? undefined : `Integrity verification failed: ${missing_files.length} missing, ${mismatched_files.length} corrupted`,
    };
  }
}

/**
 * Convenience function to verify runtime manifest files.
 */
export function verifyRuntimeManifest(manifest: RuntimeManifest, runtimeRootDir: string): VerificationResult {
  return ManifestVerifier.verifyRuntimeDirectory(runtimeRootDir, manifest);
}
