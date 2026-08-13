import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

export interface SecretMetadata {
  secret_ref: string;
  gateway_id: string;
  account_alias: string;
  masked_key: string;
  created_at: string;
  updated_at: string;
}

export interface StoredSecretPayload {
  secrets: Record<string, string>;
  metadata: SecretMetadata;
}

export class DesktopSecretVault {
  private readonly secretsFilePath: string;
  private readonly masterKey: Buffer;

  constructor(secretsDir: string, encryptionKeyHex?: string) {
    this.secretsFilePath = path.join(secretsDir, 'vault.enc');

    if (encryptionKeyHex && encryptionKeyHex.length === 64) {
      this.masterKey = Buffer.from(encryptionKeyHex, 'hex');
    } else {
      // Deterministic machine salt or local fallback
      const machineSeed = `${process.env.COMPUTERNAME || process.env.HOSTNAME || 'QUANT_DESKTOP'}_SECURE_SEED_V1`;
      this.masterKey = crypto.createHash('sha256').update(machineSeed).digest();
    }
  }

  /**
   * Helper to encrypt data with AES-256-GCM.
   */
  private encrypt(plainText: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.masterKey, iv);
    const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();

    return Buffer.concat([iv, tag, encrypted]).toString('base64');
  }

  /**
   * Helper to decrypt data with AES-256-GCM.
   */
  private decrypt(cipherTextBase64: string): string {
    const data = Buffer.from(cipherTextBase64, 'base64');
    const iv = data.subarray(0, 12);
    const tag = data.subarray(12, 28);
    const encrypted = data.subarray(28);

    const decipher = crypto.createDecipheriv('aes-256-gcm', this.masterKey, iv);
    decipher.setAuthTag(tag);

    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  }

  private loadAll(): Record<string, StoredSecretPayload> {
    if (!fs.existsSync(this.secretsFilePath)) {
      return {};
    }
    try {
      const encryptedData = fs.readFileSync(this.secretsFilePath, 'utf8');
      const decrypted = this.decrypt(encryptedData);
      return JSON.parse(decrypted);
    } catch {
      return {};
    }
  }

  private saveAll(data: Record<string, StoredSecretPayload>): void {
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
  public storeSecret(
    secretRef: string,
    gatewayId: string,
    accountAlias: string,
    secrets: Record<string, string>,
  ): SecretMetadata {
    const all = this.loadAll();
    const primaryKey = Object.values(secrets)[0] || '';
    const maskedKey = primaryKey.length > 4 ? `****${primaryKey.slice(-4)}` : '****';
    const now = new Date().toISOString();

    const metadata: SecretMetadata = {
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
  public getSecret(secretRef: string): Record<string, string> | null {
    const all = this.loadAll();
    return all[secretRef]?.secrets || null;
  }

  /**
   * Returns safe metadata without any plain text passwords/keys.
   */
  public getMetadata(secretRef: string): SecretMetadata | null {
    const all = this.loadAll();
    return all[secretRef]?.metadata || null;
  }

  /**
   * Returns safe metadata for all stored secrets.
   */
  public listMetadata(): SecretMetadata[] {
    const all = this.loadAll();
    return Object.values(all).map((item) => item.metadata);
  }

  /**
   * Deletes a secret by its reference.
   */
  public deleteSecret(secretRef: string): boolean {
    const all = this.loadAll();
    if (all[secretRef]) {
      delete all[secretRef];
      this.saveAll(all);
      return true;
    }
    return false;
  }
}
