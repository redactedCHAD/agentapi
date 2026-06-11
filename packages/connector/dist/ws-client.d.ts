import { EventEmitter } from "events";
import type { ClientMessage } from "./protocol";
export interface WsClientOptions {
    wsUrl: string;
    apiKey: string;
    machineId: string;
    heartbeatIntervalMs: number;
    reconnectMinMs: number;
    reconnectMaxMs: number;
    reconnectBackoffMultiplier: number;
}
export declare class WsClient extends EventEmitter {
    private ws;
    private options;
    private reconnectTimer;
    private heartbeatTimer;
    private reconnectAttempts;
    private token;
    private _destroyed;
    constructor(options: WsClientOptions);
    get connected(): boolean;
    get authenticated(): boolean;
    /** Start the connection (blocking loop via events). */
    start(): void;
    private connect;
    /** Send a client message (line-delimited JSON). */
    send(msg: ClientMessage): boolean;
    /** Send a job result back to the server. */
    sendResult(jobId: string, id: string, ok: boolean, data?: unknown, code?: string, message?: string): boolean;
    private startHeartbeat;
    private stopHeartbeat;
    private scheduleReconnect;
    /** Graceful shutdown. */
    destroy(): void;
}
//# sourceMappingURL=ws-client.d.ts.map