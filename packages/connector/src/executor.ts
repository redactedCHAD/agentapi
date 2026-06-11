// executor.ts — receives jobs, translates to qbXML, returns results

import { getLogger } from "./logger";
import { jsonToQbxml, parseQbxmlResponse, qbxmlErrorCodeToHttp } from "./qbxml";

export class Executor {
  private tunnelMode: boolean;
  constructor(tunnelMode = true) { this.tunnelMode = tunnelMode; }

  processJob(jobId: string, id: string, entity: string, op: string, params: Record<string, unknown>) {
    getLogger().info("executor: processing", { jobId, entity, op });
    try {
      const qbReq = jsonToQbxml(entity, op, params);
      if (this.tunnelMode) {
        return { status: "ok" as const, data: { qbxml: qbReq.xml, requestId: qbReq.requestId, entity, op } };
      }
      return { status: "error" as const, code: "NOT_IMPLEMENTED", message: "Local exec not implemented — use tunnel mode" };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return { status: "error" as const, code: "EXECUTOR_ERROR", message: msg };
    }
  }

  parseResponse(xml: string) { return parseQbxmlResponse(xml); }
  mapErrorCode(code: string) { return qbxmlErrorCodeToHttp(code); }
}
