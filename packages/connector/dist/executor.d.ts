import { parseQbxmlResponse } from "./qbxml";
export interface ExecutorOptions {
    /** If true, return the translated qbXML in the result.data field (tunnel mode). */
    tunnelMode: boolean;
}
export declare class Executor {
    private opts;
    constructor(opts?: Partial<ExecutorOptions>);
    /**
     * Process a single job: translate JSON→qbXML, optionally execute, return result.
     * In tunnel mode, returns the qbXML so the server can relay it to a local QBWC.
     */
    processJob(jobId: string, id: string, entity: string, op: string, params: Record<string, unknown>): {
        status: "ok" | "error";
        data?: unknown;
        code?: string;
        message?: string;
    };
    /**
     * Parse a qbXML response string and return structured data.
     */
    parseResponse(xml: string): ReturnType<typeof parseQbxmlResponse>;
    /**
     * Map a qbXML status code to a connector error code string.
     */
    mapErrorCode(code: string): string;
}
//# sourceMappingURL=executor.d.ts.map