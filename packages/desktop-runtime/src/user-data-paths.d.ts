export interface UserDataLayout {
    rootDir: string;
    dataDir: string;
    secretsDir: string;
    logsDir: string;
    strategiesDir: string;
    updatesDir: string;
}
export declare class UserDataPaths {
    /**
     * Resolves the root user data directory for Quant Desktop.
     */
    static getRootDir(customRoot?: string): string;
    /**
     * Returns all standard subdirectories for Quant Desktop storage.
     */
    static getLayout(customRoot?: string): UserDataLayout;
    /**
     * Ensures all required user data directories exist on disk.
     */
    static ensureDirectoriesExist(customRoot?: string): UserDataLayout;
}
//# sourceMappingURL=user-data-paths.d.ts.map