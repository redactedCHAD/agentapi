export interface UpdateManifest {
    version: string;
    url: string;
    sha256?: string;
    releaseNotes?: string;
    minVersion?: string;
}
export interface UpdaterOptions {
    manifestUrl: string;
    checkIntervalMs: number;
    currentVersion: string;
    installDir: string;
}
export declare class Updater {
    private opts;
    private timer;
    constructor(opts: UpdaterOptions);
    /** Start periodic update checks. */
    start(): void;
    /** Stop periodic checks. */
    stop(): void;
    /** Check the manifest URL for a new version. */
    check(): Promise<UpdateManifest | null>;
    /**
     * Download and apply an update.
     * In Electron context, this delegates to electron-updater.
     * For service mode, downloads the binary and swaps it.
     */
    applyUpdate(manifest: UpdateManifest): Promise<boolean>;
    private fetchManifest;
    private downloadFile;
    private sha256File;
    private isNewer;
}
//# sourceMappingURL=updater.d.ts.map