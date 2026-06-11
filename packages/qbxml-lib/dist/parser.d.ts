import type { QBXMLParseResult, QBError } from './types';
/**
 * Parses qbXML response XML into structured JSON objects.
 * This is the reverse translation: qbXML → REST/JSON.
 */
export declare class QBXMLParser {
    /**
     * Parse a qbXML response string into an array of results.
     */
    parse(xml: string): Promise<QBXMLParseResult[]>;
    private parseResponse;
    /**
     * Normalize qbXML response entity into a flat JSON object.
     */
    private normalizeEntity;
    /**
     * Flatten a qbXML entity response into a clean JSON object.
     * Converts QB-specific field names and reference structures.
     */
    private flattenEntity;
    private flattenAddress;
    /**
     * Translate qbXML error codes to REST-equivalent errors.
     */
    static translateError(statusCode: number, statusMessage: string): QBError;
}
//# sourceMappingURL=parser.d.ts.map