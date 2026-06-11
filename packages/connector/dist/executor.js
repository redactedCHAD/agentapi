"use strict";
// executor.ts — receives jobs, translates to qbXML, executes against QBD
// In this Node.js agent, qbXML goes out via the same WebSocket (server delegates to local QB)
// or through a local SOAP endpoint. For now we implement the "tunnel" model:
// the server sends jobs to this agent, agent translates JSON→qbXML, returns the qbXML
// for the local QBWC pipe.
Object.defineProperty(exports, "__esModule", { value: true });
exports.Executor = void 0;
const logger_1 = require("./logger");
const qbxml_1 = require("./qbxml");
const DEFAULTS = {
    tunnelMode: true,
};
class Executor {
    constructor(opts) {
        this.opts = { ...DEFAULTS, ...opts };
    }
    /**
     * Process a single job: translate JSON→qbXML, optionally execute, return result.
     * In tunnel mode, returns the qbXML so the server can relay it to a local QBWC.
     */
    processJob(jobId, id, entity, op, params) {
        (0, logger_1.getLogger)().info("executor: processing job", { jobId, entity, op });
        try {
            const qbReq = (0, qbxml_1.jsonToQbxml)(entity, op, params);
            (0, logger_1.getLogger)().debug("executor: translated to qbXML", { requestId: qbReq.requestId, xmlLength: qbReq.xml.length });
            if (this.opts.tunnelMode) {
                // Return the qbXML in the result for the server-side QBWC pipe
                return {
                    status: "ok",
                    data: {
                        qbxml: qbReq.xml,
                        requestId: qbReq.requestId,
                        entity,
                        op,
                    },
                };
            }
            // Future: local execution via QBFC COM bridge or local SOAP
            return {
                status: "error",
                code: "NOT_IMPLEMENTED",
                message: "Local execution not yet implemented — use tunnel mode",
            };
        }
        catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            (0, logger_1.getLogger)().error("executor: job failed", { jobId, err: errMsg });
            return {
                status: "error",
                code: "EXECUTOR_ERROR",
                message: errMsg,
            };
        }
    }
    /**
     * Parse a qbXML response string and return structured data.
     */
    parseResponse(xml) {
        return (0, qbxml_1.parseQbxmlResponse)(xml);
    }
    /**
     * Map a qbXML status code to a connector error code string.
     */
    mapErrorCode(code) {
        return (0, qbxml_1.qbxmlErrorCodeToHttp)(code);
    }
}
exports.Executor = Executor;
//# sourceMappingURL=executor.js.map