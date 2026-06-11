import type { QBXMLSingleRequest } from './types';
/**
 * Builds qbXML request strings from structured JSON objects.
 * This is the core translation layer: REST/JSON → qbXML.
 */
export declare class QBXMLBuilder {
    private qbxmlVersion;
    private onError;
    constructor(options?: {
        qbxmlVersion?: string;
        onError?: 'stopOnError' | 'continueOnError';
    });
    /**
     * Build a complete qbXML request envelope from one or more operations.
     */
    build(requests: QBXMLSingleRequest[]): string;
    /**
     * Build a single request element.
     */
    private buildSingleRequest;
    private buildQueryRequest;
    private buildReportRequest;
    private buildDeleteRequest;
    private buildMutationRequest;
    private buildFilter;
    private buildFields;
    private buildCustomerFields;
    private buildVendorFields;
    private buildItemFields;
    private buildInvoiceFields;
    private buildPaymentFields;
    private buildGenericFields;
    private buildAddress;
    private buildEntityRef;
    private escapeXml;
}
//# sourceMappingURL=builder.d.ts.map