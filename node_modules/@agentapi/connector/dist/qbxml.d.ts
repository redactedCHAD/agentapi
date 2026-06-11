export interface QbxmlRequest {
    xml: string;
    requestId: string;
}
export interface QbxmlParseResult {
    success: boolean;
    statusCode: string;
    statusMessage: string;
    data?: Record<string, unknown>;
}
/**
 * Translate a REST/JSON operation into a qbXML request envelope.
 * @param entity  e.g. "Customer", "Invoice", "Item"
 * @param op      e.g. "Add", "Mod", "Query"
 * @param params  operation-specific parameters (from the WebSocket job payload)
 */
export declare function jsonToQbxml(entity: string, op: string, params: Record<string, unknown>): QbxmlRequest;
/**
 * Parse a qbXML response string into a structured result.
 * Handles both success and error responses.
 */
export declare function parseQbxmlResponse(xml: string): QbxmlParseResult;
export declare function qbxmlErrorCodeToHttp(code: string): string;
//# sourceMappingURL=qbxml.d.ts.map