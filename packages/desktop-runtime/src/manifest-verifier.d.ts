import { RuntimeManifest } from './manifest';
export interface VerificationResult {
    valid: boolean;
    runtime_id: string;
    checked_files_count: number;
    missing_files: string[];
    mismatched_files: Array<{
        file: string;
        expected_sha256: string;
        actual_sha256: string;
    }>;
    error?: string;
}
export declare class ManifestVerifier {
    /**
     * Calculates the SHA-256 hex digest of a file.
     */
    static hashFile(filePath: string): string;
    /**
     * Reads and parses a RuntimeManifest from a json file.
     */
    static loadManifest(manifestPath: string): RuntimeManifest;
    /**
     * Verifies all files specified in the manifest against the runtime root directory.
     */
    static verifyRuntimeDirectory(runtimeRootDir: string, manifest: RuntimeManifest): VerificationResult;
}
//# sourceMappingURL=manifest-verifier.d.ts.map