// Protocol types for the WebSocket tunnel framing

export type ServerMessage =
  | { type: "auth_ok"; token: string }
  | { type: "auth_fail"; reason: string }
  | { type: "job"; jobId: string; id: string; entity: string; op: string; params: Record<string, unknown> }
  | { type: "ping" }
  | { type: "update_available"; version: string; url: string };

export type ClientMessage =
  | { type: "auth"; apiKey: string; machineId: string }
  | { type: "result"; jobId: string; id: string; status: "ok" | "error"; data?: unknown; code?: string; message?: string }
  | { type: "pong" }
  | { type: "status"; connected: boolean; version: string };

export function serialize(msg: ServerMessage | ClientMessage): string {
  return JSON.stringify(msg) + "\n";
}

export function deserialize(line: string): ServerMessage | null {
  try { return JSON.parse(line) as ServerMessage; }
  catch { return null; }
}
