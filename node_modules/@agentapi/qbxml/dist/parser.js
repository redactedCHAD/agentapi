"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QBXMLParser = void 0;
// packages/qbxml-lib/src/parser.ts
const xml2js_1 = require("xml2js");
/**
 * Parses qbXML response XML into structured JSON objects.
 * This is the reverse translation: qbXML → REST/JSON.
 */
class QBXMLParser {
    /**
     * Parse a qbXML response string into an array of results.
     */
    async parse(xml) {
        const parsed = await (0, xml2js_1.parseStringPromise)(xml, {
            explicitArray: false,
            explicitRoot: false,
            mergeAttrs: true,
        });
        const results = [];
        const msgs = parsed?.QBXML?.QBXMLMsgsRs || parsed?.QBXMLMsgsRs;
        if (!msgs)
            return results;
        // Each response type is a separate key in the response
        for (const [key, value] of Object.entries(msgs)) {
            if (key === '$')
                continue; // skip attributes
            const response = value;
            const result = this.parseResponse(key, response);
            results.push(result);
        }
        return results;
    }
    parseResponse(responseTag, response) {
        const statusCode = parseInt(response.statusCode, 10);
        const statusMessage = response.statusMessage || '';
        const requestID = response.requestID || '';
        // Extract the actual data (e.g., CustomerRet, InvoiceRet, etc.)
        const retKey = Object.keys(response).find(k => k !== 'statusCode' && k !== 'statusMessage' && k !== 'requestID');
        const rawData = retKey ? response[retKey] : undefined;
        return {
            success: statusCode === 0,
            requestID,
            statusCode,
            statusMessage,
            data: this.normalizeEntity(retKey, rawData),
        };
    }
    /**
     * Normalize qbXML response entity into a flat JSON object.
     */
    normalizeEntity(retKey, raw) {
        if (!raw)
            return {};
        // Handle arrays (from queries returning multiple records)
        if (Array.isArray(raw)) {
            return raw.map(item => this.flattenEntity(item));
        }
        return this.flattenEntity(raw);
    }
    /**
     * Flatten a qbXML entity response into a clean JSON object.
     * Converts QB-specific field names and reference structures.
     */
    flattenEntity(entity) {
        const result = {};
        for (const [key, value] of Object.entries(entity)) {
            if (key === '$')
                continue;
            if (value && typeof value === 'object' && !Array.isArray(value)) {
                const obj = value;
                // Handle entity references: { ListID: "...", FullName: "..." }
                if (obj.ListID !== undefined) {
                    result[`${key}Ref`] = obj.ListID;
                    result[`${key}Name`] = obj.FullName;
                    continue;
                }
                // Handle address blocks
                if (key === 'BillAddress' || key === 'ShipAddress') {
                    result[key] = this.flattenAddress(obj);
                    continue;
                }
                // Handle arrays of line items
                if (key === 'InvoiceRet' || key === 'SalesReceiptRet') {
                    // Already at the entity level, flatten nested
                }
                // Recursively flatten
                result[key] = this.flattenEntity(obj);
            }
            else if (Array.isArray(value)) {
                result[key] = value.map(item => typeof item === 'object' ? this.flattenEntity(item) : item);
            }
            else {
                // Convert boolean strings
                if (value === 'true') {
                    result[key] = true;
                    continue;
                }
                if (value === 'false') {
                    result[key] = false;
                    continue;
                }
                // Convert numeric strings
                if (typeof value === 'string' && /^\d+(\.\d+)?$/.test(value)) {
                    const num = parseFloat(value);
                    if (!isNaN(num) && String(num) === value) {
                        result[key] = num;
                        continue;
                    }
                }
                result[key] = value;
            }
        }
        return result;
    }
    flattenAddress(addr) {
        return {
            line1: addr.Addr1 || '',
            line2: addr.Addr2 || '',
            line3: addr.Addr3 || '',
            city: addr.City || '',
            state: addr.State || '',
            postal_code: addr.PostalCode || '',
            country: addr.Country || '',
        };
    }
    /**
     * Translate qbXML error codes to REST-equivalent errors.
     */
    static translateError(statusCode, statusMessage) {
        const errorMap = {
            0: { httpStatus: 200, code: 'OK' },
            3120: { httpStatus: 404, code: 'QB_NOT_FOUND' },
            3180: { httpStatus: 403, code: 'QB_ACCESS_DENIED' },
            3250: { httpStatus: 422, code: 'QB_INVALID_REQUEST' },
            3260: { httpStatus: 409, code: 'QB_NAME_EXISTS' },
            3270: { httpStatus: 422, code: 'QB_VALIDATION_ERROR' },
            [-1]: { httpStatus: 502, code: 'QB_GENERAL_ERROR' },
        };
        const mapped = errorMap[statusCode] || { httpStatus: 502, code: 'QB_UNKNOWN_ERROR' };
        return {
            statusCode,
            statusMessage,
            httpStatus: mapped.httpStatus,
            code: mapped.code,
            message: mapped.httpStatus >= 500
                ? `QuickBooks returned an error: ${statusMessage}`
                : statusMessage,
        };
    }
}
exports.QBXMLParser = QBXMLParser;
//# sourceMappingURL=parser.js.map