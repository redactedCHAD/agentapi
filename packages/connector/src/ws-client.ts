// ws-client.ts — WebSocket connection manager with TLS, reconnect, and framing

import * as WebSocket from "ws";
import { EventEmitter } from "events";
import { getLogger } from "./logger";
import type { ClientMessage } from "./protocol";

export interface WsClientOptions {
  wsUrl: string; apiKey: string; machineId: string;
  heartbeatIntervalMs: number; reconnectMinMs: number; reconnectMaxMs: number;
  reconnectBackoffMultiplier: number;
}

export class WsClient extends EventEmitter {
  private ws: WebSocket | null = null;
  private options: WsClientOptions;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private reconnectAttempts = 0;
  private token: string | null = null;
  private _destroyed = false;

  constructor(options: WsClientOptions) { super(); this.options = options; }
  get connected(): boolean { return this.ws !== null && this.ws.readyState === WebSocket.OPEN; }
  get authenticated(): boolean { return this.token !== null; }

  start(): void { if (!this._destroyed) this.connect(); }

  private connect(): void {
    if (this._destroyed) return;
    try {
      this.ws = new WebSocket(this.options.wsUrl, {
        headers: { "x-api-key": this.options.apiKey, "x-machine-id": this.options.machineId },
        rejectUnauthorized: true,
      });
    } catch (err) { getLogger().error("ws: creation failed", { err }); this.scheduleReconnect(); return; }

    this.ws.on("open", () => {
      getLogger().info("ws: connected, sending auth");
      this.reconnectAttempts = 0;
      this.send({ type: "auth", apiKey: this.options.apiKey, machineId: this.options.machineId });
      this.startHeartbeat();
    });

    this.ws.on("message", (data: WebSocket.Data) => {
      const lines = data.toString().split("\n").filter((l) => l.trim());
      for (const line of lines) {
        try {
          const msg = JSON.parse(line);
          if (msg.type === "auth_ok") { this.token = msg.token; getLogger().info("ws: auth OK"); this.emit("authenticated", msg); }
          else if (msg.type === "auth_fail") { getLogger().error("ws: auth failed", { reason: msg.reason }); this.emit("auth_failed", msg); }
          else if (msg.type === "job") { this.emit("job", msg); }
          else if (msg.type === "ping") { this.send({ type: "pong" }); }
          else if (msg.type === "update_available") { getLogger().info("ws: update", { version: msg.version }); this.emit("update_available", msg); }
        } catch { getLogger().warn("ws: bad frame", { raw: line.substring(0, 200) }); }
      }
    });

    this.ws.on("close", (code: number, reason: Buffer) => {
      getLogger().warn("ws: disconnected", { code, reason: reason.toString() });
      this.stopHeartbeat(); this.token = null;
      this.emit("disconnected", { code, reason: reason.toString() });
      if (!this._destroyed) this.scheduleReconnect();
    });

    this.ws.on("error", (err: Error) => { getLogger().error("ws: error", { err: err.message }); });
  }

  send(msg: ClientMessage): boolean {
    if (!this.connected) { getLogger().warn("ws: cannot send"); return false; }
    this.ws!.send(JSON.stringify(msg) + "\n"); return true;
  }

  sendResult(jobId: string, id: string, ok: boolean, data?: unknown, code?: string, message?: string): boolean {
    return this.send({ type: "result", jobId, id, status: ok ? "ok" : "error", data, code, message });
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => { if (this.connected) (this.ws as WebSocket).ping(); }, this.options.heartbeatIntervalMs);
  }
  private stopHeartbeat(): void { if (this.heartbeatTimer) { clearInterval(this.heartbeatTimer); this.heartbeatTimer = null; } }

  private scheduleReconnect(): void {
    if (this._destroyed) return;
    const delay = Math.min(this.options.reconnectMinMs * Math.pow(this.options.reconnectBackoffMultiplier, this.reconnectAttempts), this.options.reconnectMaxMs);
    this.reconnectAttempts++;
    getLogger().info(`ws: reconnect in ${delay}ms (#${this.reconnectAttempts})`);
    this.reconnectTimer = setTimeout(() => this.connect(), delay);
  }

  destroy(): void {
    this._destroyed = true; this.stopHeartbeat();
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
    if (this.ws) { this.ws.removeAllListeners(); this.ws.close(1000, "shutdown"); this.ws = null; }
  }
}
