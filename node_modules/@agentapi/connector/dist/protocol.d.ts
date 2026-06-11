/** Messages FROM the cloud server to the connector (client). */
export type ServerMessage = {
    type: "auth_ok";
    token: string;
} | {
    type: "auth_fail";
    reason: string;
} | {
    type: "job";
    jobId: string;
    id: string;
    entity: string;
    op: string;
    params: Record<string, unknown>;
} | {
    type: "ping";
} | {
    type: "update_available";
    version: string;
    url: string;
};
/** Messages FROM the connector (client) to the cloud server. */
export type ClientMessage = {
    type: "auth";
    apiKey: string;
    machineId: string;
} | {
    type: "result";
    jobId: string;
    id: string;
    status: "ok" | "error";
    data?: unknown;
    code?: string;
    message?: string;
} | {
    type: "pong";
} | {
    type: "log";
    level: string;
    message: string;
} | {
    type: "status";
    connected: boolean;
    version: string;
};
/** Serialize a message to a newline-terminated JSON string. */
export declare function serialize(msg: ServerMessage | ClientMessage): string;
/** Parse a received line into a typed message. Returns null on invalid JSON. */
export declare function deserialize(line: string): ServerMessage | null;
//# sourceMappingURL=protocol.d.ts.map