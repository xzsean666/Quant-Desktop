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
exports.StrategyArtifactService = exports.StrategyArtifactSchema = void 0;
const crypto = __importStar(require("node:crypto"));
const zod_1 = require("zod");
const shared_1 = require("@quant/shared");
exports.StrategyArtifactSchema = zod_1.z.object({
    strategy_id: zod_1.z.string().min(1),
    name: zod_1.z.string().min(1),
    class_name: zod_1.z.string().min(1),
    file_name: zod_1.z.string().min(1),
    source_code: zod_1.z.string().min(1),
    source_hash: zod_1.z.string().min(1),
    parameters: zod_1.z.record(zod_1.z.union([zod_1.z.string(), zod_1.z.number(), zod_1.z.boolean()])),
    created_at: shared_1.ISODateStringSchema,
    author: zod_1.z.string().default('Quant Desktop User'),
    is_verified: zod_1.z.boolean().default(false),
}).strict();
class StrategyArtifactService {
    /**
     * Computes SHA-256 hash of the python strategy source code.
     */
    static computeCodeHash(sourceCode) {
        return crypto.createHash('sha256').update(sourceCode.trim()).digest('hex');
    }
    /**
     * Creates a verified StrategyArtifact from code and parameter definitions.
     */
    static createArtifact(params) {
        // Sanitize file_name to prevent path traversal
        const safeFileName = params.file_name.replace(/[^a-zA-Z0-9_.-]/g, '_');
        if (!safeFileName.endsWith('.py')) {
            throw new Error(`Strategy file name must end with .py: ${params.file_name}`);
        }
        const source_hash = StrategyArtifactService.computeCodeHash(params.source_code);
        return exports.StrategyArtifactSchema.parse({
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
        });
    }
    /**
     * Validates artifact integrity against its code hash.
     */
    static verifyArtifactIntegrity(artifact) {
        const calculatedHash = StrategyArtifactService.computeCodeHash(artifact.source_code);
        return calculatedHash.toLowerCase() === artifact.source_hash.toLowerCase();
    }
}
exports.StrategyArtifactService = StrategyArtifactService;
