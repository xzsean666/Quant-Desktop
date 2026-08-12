import type { StoragePort } from './ports';

export class InMemoryStoragePort implements StoragePort {
  public objects = new Set<string>();

  constructor(initialObjects: string[] = []) {
    this.objects = new Set(initialObjects);
  }

  public async generatePresignedGetUrl(
    storageKey: string,
    expiresInSeconds: number = 1800
  ): Promise<string> {
    const clampedTtl = Math.max(600, Math.min(1800, expiresInSeconds));
    const token = Buffer.from(`${storageKey}:${Date.now() + clampedTtl * 1000}`).toString('base64url');
    return `https://storage.quant.local/download/${encodeURI(storageKey)}?token=${token}&expires_in=${clampedTtl}`;
  }

  public async checkObjectExists(storageKey: string): Promise<boolean> {
    return this.objects.has(storageKey);
  }
}
