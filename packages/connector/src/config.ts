// ConnectorConfig — typed configuration for the connector agent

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

const DEFAULT_CONFIG: ConnectorConfig = {
  wsUrl: "wss://api.agentapi.website/ws/qbd",
  apiKey: "",
  machineId: "",
  updateManifestUrl: "https://api.agentapi.website/updates/latest.json",
  updateCheckIntervalMs: 15 * 60 * 1000,
  heartbeatIntervalMs: 30 * 1000,
  reconnectMinMs: 1000,
  reconnectMaxMs: 60 * 1000,
  reconnectBackoffMultiplier: 2,
  logLevel: "info",
};

export function loadConfig(overrides?: Partial<ConnectorConfig>): ConnectorConfig {
  const env: Record<string, string | undefined> = process.env;
  return {
    ...DEFAULT_CONFIG,
    apiKey: env.AGENTAPI_KEY || env.CONNECTOR_API_KEY || "",
    machineId: env.AGENTAPI_MACHINE_ID || env.CONNECTOR_MACHINE_ID || "",
    wsUrl: env.AGENTAPI_WS_URL || env.CONNECTOR_WS_URL || DEFAULT_CONFIG.wsUrl,
    updateManifestUrl: env.AGENTAPI_UPDATE_URL || env.CONNECTOR_UPDATE_URL || DEFAULT_CONFIG.updateManifestUrl,
    logLevel: (env.AGENTAPI_LOG_LEVEL as ConnectorConfig["logLevel"]) || DEFAULT_CONFIG.logLevel,
    logFile: env.AGENTAPI_LOG_FILE || env.CONNECTOR_LOG_FILE,
    ...overrides,
  };
}

export function validateConfig(cfg: ConnectorConfig): void {
  const errors: string[] = [];
  if (!cfg.apiKey) errors.push("apiKey is required (set AGENTAPI_KEY env var)");
  if (!cfg.machineId) errors.push("machineId is required (set AGENTAPI_MACHINE_ID env var)");
  if (!cfg.wsUrl) errors.push("wsUrl is required");
  if (errors.length > 0) {
    throw new Error("Config validation failed:\n  - " + errors.join("\n  - "));
  }
}
