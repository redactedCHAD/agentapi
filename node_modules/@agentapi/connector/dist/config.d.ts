export interface ConnectorConfig {
    wsUrl: string;
    apiKey: string;
    machineId: string;
    updateManifestUrl: string;
    updateCheckIntervalMs: number;
    heartbeatIntervalMs: number;
    reconnectMinMs: number;
    reconnectMaxMs: number;
    reconnectBackoffMultiplier: number;
    logLevel: "debug" | "info" | "warn" | "error";
    logFile?: string;
}
/**
 * Load config from environment variables / CLI args / config file.
 * Priority: CLI args > env vars > config file > defaults.
 */
export declare function loadConfig(overrides?: Partial<ConnectorConfig>): ConnectorConfig;
/** Validate that required config fields are present. */
export declare function validateConfig(cfg: ConnectorConfig): void;
//# sourceMappingURL=config.d.ts.map