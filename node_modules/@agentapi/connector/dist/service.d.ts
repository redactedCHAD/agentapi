export interface ServiceOptions {
    /** Path to the main entry script (dist/index.js). */
    scriptPath: string;
    /** Node executable path. */
    nodePath: string;
    /** Working directory. */
    workingDir: string;
    /** Additional arguments to pass to the script. */
    args?: string[];
}
export declare class WindowsService {
    private opts;
    constructor(opts: ServiceOptions);
    /** Install the service (requires admin). */
    install(): void;
    /** Uninstall the service (requires admin). */
    uninstall(): void;
    /** Start the service. */
    start(): void;
    /** Stop the service. */
    stop(): void;
    /** Run a SC (Service Control) command. */
    private runScCommand;
}
/**
 * Simple process watchdog — if the main process exits, restart it.
 * This is the non-service-mode runner (for development or PM2 usage).
 */
export declare class ProcessWatchdog {
    private scriptPath;
    private nodePath;
    private child;
    private _running;
    constructor(scriptPath: string, nodePath?: string);
    start(): void;
    stop(): void;
    private spawn;
}
//# sourceMappingURL=service.d.ts.map