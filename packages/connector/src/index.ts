import * as path from "path";
import { loadConfig, validateConfig } from "./config";
import { createLogger, getLogger } from "./logger";
import { WsClient } from "./ws-client";
import { Executor } from "./executor";
import { Updater } from "./updater";
import { machineIdSync } from "node-machine-id";

const VERSION = "0.1.0";
function setupMachineId(): string {
  try { return machineIdSync({ original: true }); }
  catch { return `machine-${Date.now().toString(36)}`; }
}

async function main() {
  const config = loadConfig();
  if (!config.machineId) { config.machineId = setupMachineId(); process.env.AGENTAPI_MACHINE_ID = config.machineId; }
  try { validateConfig(config); } catch (e: unknown) { console.error("FATAL:", e instanceof Error ? e.message : e); process.exit(1); }
  createLogger(config);
  const log = getLogger();
  log.info(`Connector v${VERSION}`, { wsUrl: config.wsUrl, machineId: config.machineId });

  const executor = new Executor(true);
  const ws = new WsClient({ wsUrl: config.wsUrl, apiKey: config.apiKey, machineId: config.machineId, heartbeatIntervalMs: config.heartbeatIntervalMs, reconnectMinMs: config.reconnectMinMs, reconnectMaxMs: config.reconnectMaxMs, reconnectBackoffMultiplier: config.reconnectBackoffMultiplier });

  ws.on("job", (msg: { jobId: string; id: string; entity: string; op: string; params: Record<string, unknown> }) => {
    const result = executor.processJob(msg.jobId, msg.id, msg.entity, msg.op, msg.params);
    ws.sendResult(msg.jobId, msg.id, result.status === "ok", result.data, result.code, result.message);
  });
  ws.on("authenticated", () => ws.send({ type: "status", connected: true, version: VERSION }));
  ws.on("disconnected", () => log.warn("connector: disconnected"));
  ws.on("update_available", (u: { version: string }) => log.info("connector: update available", u));

  const updater = new Updater({ manifestUrl: config.updateManifestUrl, checkIntervalMs: config.updateCheckIntervalMs, currentVersion: VERSION, installDir: path.dirname(process.execPath) });
  updater.start(); ws.start();

  const shutdown = (sig: string) => { log.info(`${sig}, shutting down`); updater.stop(); ws.destroy(); process.exit(0); };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  log.info("connector: running");
}

main().catch(e => { console.error("FATAL:", e.message); process.exit(1); });
export { loadConfig, validateConfig, createLogger, WsClient, Executor, Updater };
