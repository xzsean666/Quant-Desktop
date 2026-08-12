export interface StoragePort {
  generatePresignedGetUrl(storageKey: string, expiresInSeconds: number): Promise<string>;
  checkObjectExists(storageKey: string): Promise<boolean>;
}
