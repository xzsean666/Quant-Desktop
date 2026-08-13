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
export declare class DesktopSecretVault {
    private readonly secretsFilePath;
    private readonly masterKey;
    constructor(secretsDir: string, encryptionKeyHex?: string);
    /**
     * Helper to encrypt data with AES-256-GCM.
     */
    private encrypt;
    /**
     * Helper to decrypt data with AES-256-GCM.
     */
    private decrypt;
    private loadAll;
    private saveAll;
    /**
     * Stores secret credentials for a gateway connection.
     */
    storeSecret(secretRef: string, gatewayId: string, accountAlias: string, secrets: Record<string, string>): SecretMetadata;
    /**
     * Retrieves raw secret values (for engine connect call only, never sent to UI).
     */
    getSecret(secretRef: string): Record<string, string> | null;
    /**
     * Returns safe metadata without any plain text passwords/keys.
     */
    getMetadata(secretRef: string): SecretMetadata | null;
    /**
     * Returns safe metadata for all stored secrets.
     */
    listMetadata(): SecretMetadata[];
    /**
     * Deletes a secret by its reference.
     */
    deleteSecret(secretRef: string): boolean;
}
//# sourceMappingURL=secret-storage.d.ts.map