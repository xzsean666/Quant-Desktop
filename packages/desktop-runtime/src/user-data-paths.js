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
exports.UserDataPaths = void 0;
const os = __importStar(require("node:os"));
const path = __importStar(require("node:path"));
const fs = __importStar(require("node:fs"));
class UserDataPaths {
    /**
     * Resolves the root user data directory for Quant Desktop.
     */
    static getRootDir(customRoot) {
        if (customRoot) {
            return path.resolve(customRoot);
        }
        if (process.platform === 'win32') {
            const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
            return path.join(localAppData, 'QuantDesktop');
        }
        return path.join(os.homedir(), '.quant-desktop');
    }
    /**
     * Returns all standard subdirectories for Quant Desktop storage.
     */
    static getLayout(customRoot) {
        const rootDir = UserDataPaths.getRootDir(customRoot);
        return {
            rootDir,
            dataDir: path.join(rootDir, 'data'),
            secretsDir: path.join(rootDir, 'secrets'),
            logsDir: path.join(rootDir, 'logs'),
            strategiesDir: path.join(rootDir, 'strategies'),
            updatesDir: path.join(rootDir, 'updates'),
        };
    }
    /**
     * Ensures all required user data directories exist on disk.
     */
    static ensureDirectoriesExist(customRoot) {
        const layout = UserDataPaths.getLayout(customRoot);
        for (const dir of Object.values(layout)) {
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
        }
        return layout;
    }
}
exports.UserDataPaths = UserDataPaths;
