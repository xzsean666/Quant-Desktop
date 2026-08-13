"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ManifestVerifier = void 0;
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const crypto = __importStar(require("node:crypto"));
const manifest_1 = require("./manifest");
class ManifestVerifier {
    /**
     * Calculates the SHA-256 hex digest of a file.
     */
    static hashFile(filePath) {
        const fileBuffer = fs.readFileSync(filePath);
        const hashSum = crypto.createHash('sha256');
        hashSum.update(fileBuffer);
        return hashSum.digest('hex');
    }
    /**
     * Reads and parses a RuntimeManifest from a json file.
     */
    static loadManifest(manifestPath) {
        if (!fs.existsSync(manifestPath)) {
            throw new Error(`Runtime manifest not found at: ${manifestPath}`);
        }
        const content = fs.readFileSync(manifestPath, 'utf8');
        const raw = JSON.parse(content);
        return manifest_1.RuntimeManifestSchema.parse(raw);
    }
    /**
     * Verifies all files specified in the manifest against the runtime root directory.
     */
    static verifyRuntimeDirectory(runtimeRootDir, manifest) {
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
        const missing_files = [];
        const mismatched_files = [];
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
            }
            catch (err) {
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
exports.ManifestVerifier = ManifestVerifier;
