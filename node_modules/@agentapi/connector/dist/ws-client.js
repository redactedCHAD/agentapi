"use strict";
// ws-client.ts — WebSocket connection manager with TLS, reconnect, and framing
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.WsClient = void 0;
const WebSocket = __importStar(require("ws"));
const events_1 = require("events");
const logger_1 = require("./logger");
class WsClient extends events_1.EventEmitter {
    constructor(options) {
        super();
        this.ws = null;
        this.reconnectTimer = null;
        this.heartbeatTimer = null;
        this.reconnectAttempts = 0;
        this.token = null;
        this._destroyed = false;
        this.options = options;
    }
    get connected() {
        return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
    }
    get authenticated() {
        return this.token !== null;
    }
    /** Start the connection (blocking loop via events). */
    start() {
        if (this._destroyed)
            return;
        (0, logger_1.getLogger)().info("ws-client: connecting to " + this.options.wsUrl);
        this.connect();
    }
    connect() {
        if (this._destroyed)
            return;
        try {
            this.ws = new WebSocket(this.options.wsUrl, {
                headers: {
                    "x-api-key": this.options.apiKey,
                    "x-machine-id": this.options.machineId,
                },
                // TLS is handled by wss:// — no extra config needed for standard certs
                rejectUnauthorized: true,
            });
        }
        catch (err) {
            (0, logger_1.getLogger)().error("ws-client: WebSocket creation failed", { err });
            this.scheduleReconnect();
            return;
        }
        this.ws.on("open", () => {
            (0, logger_1.getLogger)().info("ws-client: connected, sending auth");
            this.reconnectAttempts = 0;
            this.send({ type: "auth", apiKey: this.options.apiKey, machineId: this.options.machineId });
            this.startHeartbeat();
        });
        this.ws.on("message", (data) => {
            // Line-delimited JSON framing: split on newlines
            const lines = data.toString().split("\n").filter((l) => l.trim());
            for (const line of lines) {
                try {
                    const msg = JSON.parse(line);
                    if (msg.type === "auth_ok") {
                        this.token = msg.token;
                        (0, logger_1.getLogger)().info("ws-client: auth OK");
                        this.emit("authenticated", msg);
                    }
                    else if (msg.type === "auth_fail") {
                        (0, logger_1.getLogger)().error("ws-client: auth failed", { reason: msg.reason });
                        this.emit("auth_failed", msg);
                    }
                    else if (msg.type === "job") {
                        this.emit("job", msg);
                    }
                    else if (msg.type === "ping") {
                        this.send({ type: "pong" });
                    }
                    else if (msg.type === "update_available") {
                        (0, logger_1.getLogger)().info("ws-client: update available", { version: msg.version });
                        this.emit("update_available", msg);
                    }
                    else {
                        (0, logger_1.getLogger)().warn("ws-client: unknown message type", { type: msg.type });
                    }
                }
                catch {
                    (0, logger_1.getLogger)().warn("ws-client: failed to parse frame", { raw: line.substring(0, 200) });
                }
            }
        });
        this.ws.on("close", (code, reason) => {
            (0, logger_1.getLogger)().warn("ws-client: disconnected", { code, reason: reason.toString() });
            this.stopHeartbeat();
            this.token = null;
            this.emit("disconnected", { code, reason: reason.toString() });
            if (!this._destroyed)
                this.scheduleReconnect();
        });
        this.ws.on("error", (err) => {
            (0, logger_1.getLogger)().error("ws-client: WebSocket error", { err: err.message });
        });
    }
    /** Send a client message (line-delimited JSON). */
    send(msg) {
        if (!this.connected) {
            (0, logger_1.getLogger)().warn("ws-client: cannot send, not connected");
            return false;
        }
        this.ws.send(JSON.stringify(msg) + "\n");
        return true;
    }
    /** Send a job result back to the server. */
    sendResult(jobId, id, ok, data, code, message) {
        return this.send({
            type: "result",
            jobId,
            id,
            status: ok ? "ok" : "error",
            data,
            code,
            message,
        });
    }
    startHeartbeat() {
        this.stopHeartbeat();
        this.heartbeatTimer = setInterval(() => {
            if (this.connected) {
                this.ws.ping();
            }
        }, this.options.heartbeatIntervalMs);
    }
    stopHeartbeat() {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer);
            this.heartbeatTimer = null;
        }
    }
    scheduleReconnect() {
        if (this._destroyed)
            return;
        const delay = Math.min(this.options.reconnectMinMs *
            Math.pow(this.options.reconnectBackoffMultiplier, this.reconnectAttempts), this.options.reconnectMaxMs);
        this.reconnectAttempts++;
        (0, logger_1.getLogger)().info(`ws-client: reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);
        this.reconnectTimer = setTimeout(() => this.connect(), delay);
    }
    /** Graceful shutdown. */
    destroy() {
        this._destroyed = true;
        this.stopHeartbeat();
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        if (this.ws) {
            this.ws.removeAllListeners();
            this.ws.close(1000, "connector shutdown");
            this.ws = null;
        }
        (0, logger_1.getLogger)().info("ws-client: destroyed");
    }
}
exports.WsClient = WsClient;
//# sourceMappingURL=ws-client.js.map