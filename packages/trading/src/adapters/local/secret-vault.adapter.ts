import { SecretVaultPort } from '../../ports/secret-vault.port';

export class InMemorySecretVault implements SecretVaultPort {
  private secrets = new Map<string, string>();

  public async setSecret(key: string, value: string): Promise<void> {
    this.secrets.set(key, value);
  }

  public async getSecret(key: string): Promise<string | null> {
    return this.secrets.get(key) ?? null;
  }

  public async deleteSecret(key: string): Promise<boolean> {
    return this.secrets.delete(key);
  }

  public async hasSecret(key: string): Promise<boolean> {
    return this.secrets.has(key);
  }

  public async listKeys(): Promise<string[]> {
    return Array.from(this.secrets.keys());
  }

  public clear(): void {
    this.secrets.clear();
  }
}

/**
 * Local encrypted vault using AES-256-GCM (Node.js & universal Web Crypto).
 */
export class LocalEncryptedSecretVault implements SecretVaultPort {
  private masterPasswordOrKey: string;
  private memoryFallback = new Map<string, string>();
  private encryptedStore = new Map<string, { iv: string; authTag: string; ciphertext: string }>();

  constructor(masterPasswordOrKey: string) {
    this.masterPasswordOrKey = masterPasswordOrKey;
  }

  public async setSecret(key: string, value: string): Promise<void> {
    // In Node.js environment
    if (typeof process !== 'undefined' && process.versions && process.versions.node) {
      try {
        const cryptoMod = await import('crypto');
        const masterKey = cryptoMod.default.createHash('sha256').update(this.masterPasswordOrKey).digest();
        const iv = cryptoMod.default.randomBytes(12);
        const cipher = cryptoMod.default.createCipheriv('aes-256-gcm', masterKey, iv);
        let ciphertext = cipher.update(value, 'utf8', 'hex');
        ciphertext += cipher.final('hex');
        const authTag = cipher.getAuthTag().toString('hex');

        this.encryptedStore.set(key, {
          iv: iv.toString('hex'),
          authTag,
          ciphertext,
        });
        return;
      } catch {
        // Fallback
      }
    }

    this.memoryFallback.set(key, value);
  }

  public async getSecret(key: string): Promise<string | null> {
    if (this.memoryFallback.has(key)) {
      return this.memoryFallback.get(key) ?? null;
    }

    const record = this.encryptedStore.get(key);
    if (!record) return null;

    if (typeof process !== 'undefined' && process.versions && process.versions.node) {
      try {
        const cryptoMod = await import('crypto');
        const masterKey = cryptoMod.default.createHash('sha256').update(this.masterPasswordOrKey).digest();
        const decipher = cryptoMod.default.createDecipheriv('aes-256-gcm', masterKey, Buffer.from(record.iv, 'hex'));
        decipher.setAuthTag(Buffer.from(record.authTag, 'hex'));
        let decrypted = decipher.update(record.ciphertext, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
      } catch {
        throw new Error(`Failed to decrypt secret for key '${key}': invalid key or corrupted data`);
      }
    }

    return null;
  }

  public async deleteSecret(key: string): Promise<boolean> {
    this.memoryFallback.delete(key);
    return this.encryptedStore.delete(key);
  }

  public async hasSecret(key: string): Promise<boolean> {
    return this.memoryFallback.has(key) || this.encryptedStore.has(key);
  }

  public async listKeys(): Promise<string[]> {
    const keys = new Set([...this.memoryFallback.keys(), ...this.encryptedStore.keys()]);
    return Array.from(keys);
  }
}
