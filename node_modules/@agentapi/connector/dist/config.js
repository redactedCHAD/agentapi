"use strict";
// ConnectorConfig — typed configuration for the connector agent
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadConfig = loadConfig;
exports.validateConfig = validateConfig;
const DEFAULT_CONFIG = {
    wsUrl: "wss://api.agentapi.website/ws/qbd",
    apiKey: "",
    machineId: "",
    updateManifestUrl: "https://api.agentapi.website/updates/latest.json",
    updateCheckIntervalMs: 15 * 60 * 1000, // 15 min
    heartbeatIntervalMs: 30 * 1000, // 30s
    reconnectMinMs: 1000,
    reconnectMaxMs: 60 * 1000,
    reconnectBackoffMultiplier: 2,
    logLevel: "info",
};
/**
 * Load config from environment variables / CLI args / config file.
 * Priority: CLI args > env vars > config file > defaults.
 */
function loadConfig(overrides) {
    const env = process.env;
    return {
        ...DEFAULT_CONFIG,
        apiKey: env.AGENTAPI_KEY || env.CONNECTOR_API_KEY || "",
        machineId: env.AGENTAPI_MACHINE_ID || env.CONNECTOR_MACHINE_ID || "",
        wsUrl: env.AGENTAPI_WS_URL || env.CONNECTOR_WS_URL || DEFAULT_CONFIG.wsUrl,
        updateManifestUrl: env.AGENTAPI_UPDATE_URL || env.CONNECTOR_UPDATE_URL || DEFAULT_CONFIG.updateManifestUrl,
        logLevel: env.AGENTAPI_LOG_LEVEL || DEFAULT_CONFIG.logLevel,
        logFile: env.AGENTAPI_LOG_FILE || env.CONNECTOR_LOG_FILE,
        ...overrides,
    };
}
/** Validate that required config fields are present. */
function validateConfig(cfg) {
    const errors = [];
    if (!cfg.apiKey)
        errors.push("apiKey is required (set AGENTAPI_KEY env var)");
    if (!cfg.machineId)
        errors.push("machineId is required (set AGENTAPI_MACHINE_ID env var)");
    if (!cfg.wsUrl)
        errors.push("wsUrl is required");
    if (errors.length > 0) {
        throw new Error("Config validation failed:\n  - " + errors.join("\n  - "));
    }
}
//# sourceMappingURL=config.js.map