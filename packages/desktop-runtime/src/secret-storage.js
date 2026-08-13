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
exports.DesktopSecretVault = void 0;
const crypto = __importStar(require("node:crypto"));
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
class DesktopSecretVault {
    secretsFilePath;
    masterKey;
    constructor(secretsDir, encryptionKeyHex) {
        this.secretsFilePath = path.join(secretsDir, 'vault.enc');
        if (encryptionKeyHex && encryptionKeyHex.length === 64) {
            this.masterKey = Buffer.from(encryptionKeyHex, 'hex');
        }
        else {
            // Deterministic machine salt or local fallback
            const machineSeed = `${process.env.COMPUTERNAME || process.env.HOSTNAME || 'QUANT_DESKTOP'}_SECURE_SEED_V1`;
            this.masterKey = crypto.createHash('sha256').update(machineSeed).digest();
        }
    }
    /**
     * Helper to encrypt data with AES-256-GCM.
     */
    encrypt(plainText) {
        const iv = crypto.randomBytes(12);
        const cipher = crypto.createCipheriv('aes-256-gcm', this.masterKey, iv);
        const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
        const tag = cipher.getAuthTag();
        return Buffer.concat([iv, tag, encrypted]).toString('base64');
    }
    /**
     * Helper to decrypt data with AES-256-GCM.
     */
    decrypt(cipherTextBase64) {
        const data = Buffer.from(cipherTextBase64, 'base64');
        const iv = data.subarray(0, 12);
        const tag = data.subarray(12, 28);
        const encrypted = data.subarray(28);
        const decipher = crypto.createDecipheriv('aes-256-gcm', this.masterKey, iv);
        decipher.setAuthTag(tag);
        const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
        return decrypted.toString('utf8');
    }
    loadAll() {
        if (!fs.existsSync(this.secretsFilePath)) {
            return {};
        }
        try {
            const encryptedData = fs.readFileSync(this.secretsFilePath, 'utf8');
            const decrypted = this.decrypt(encryptedData);
            return JSON.parse(decrypted);
        }
        catch {
            return {};
        }
    }
    saveAll(data) {
        const plainText = JSON.stringify(data);
        const encrypted = this.encrypt(plainText);
        const dir = path.dirname(this.secretsFilePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(this.secretsFilePath, encrypted, 'utf8');
    }
    /**
     * Stores secret credentials for a gateway connection.
     */
    storeSecret(secretRef, gatewayId, accountAlias, secrets) {
        const all = this.loadAll();
        const primaryKey = Object.values(secrets)[0] || '';
        const maskedKey = primaryKey.length > 4 ? `****${primaryKey.slice(-4)}` : '****';
        const now = new Date().toISOString();
        const metadata = {
            secret_ref: secretRef,
            gateway_id: gatewayId,
            account_alias: accountAlias,
            masked_key: maskedKey,
            created_at: all[secretRef]?.metadata.created_at || now,
            updated_at: now,
        };
        all[secretRef] = {
            secrets,
            metadata,
        };
        this.saveAll(all);
        return metadata;
    }
    /**
     * Retrieves raw secret values (for engine connect call only, never sent to UI).
     */
    getSecret(secretRef) {
        const all = this.loadAll();
        return all[secretRef]?.secrets || null;
    }
    /**
     * Returns safe metadata without any plain text passwords/keys.
     */
    getMetadata(secretRef) {
        const all = this.loadAll();
        return all[secretRef]?.metadata || null;
    }
    /**
     * Returns safe metadata for all stored secrets.
     */
    listMetadata() {
        const all = this.loadAll();
        return Object.values(all).map((item) => item.metadata);
    }
    /**
     * Deletes a secret by its reference.
     */
    deleteSecret(secretRef) {
        const all = this.loadAll();
        if (all[secretRef]) {
            delete all[secretRef];
            this.saveAll(all);
            return true;
        }
        return false;
    }
}
exports.DesktopSecretVault = DesktopSecretVault;
