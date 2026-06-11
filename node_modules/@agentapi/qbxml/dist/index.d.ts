export { QBXMLBuilder } from './builder';
export { QBXMLParser } from './parser';
export type { QBEntity, QBOperation, QBRequestOptions, QBWCCredentials, CustomerFields, VendorFields, ItemFields, InvoiceFields, ReceivePaymentFields, InvoiceLine, Address, EntityRef, QueryFilter, ReportQueryOptions, ReportType, QBXMLRequest, QBXMLSingleRequest, QBXMLParseResult, QBError, EntityFields, } from './types';
import type { CustomerFields, VendorFields, ItemFields, InvoiceFields, ReceivePaymentFields, QueryFilter, ReportQueryOptions, QBXMLParseResult } from './types';
/**
 * High-level QuickBooks Desktop client.
 * Translates method calls → qbXML → response → JSON.
 */
export declare class QuickBooksClient {
    private builder;
    private parser;
    constructor(options?: {
        qbxmlVersion?: string;
    });
    buildCustomerAdd(fields: CustomerFields): string;
    buildCustomerQuery(filter?: QueryFilter): string;
    buildCustomerMod(listID: string, fields: Partial<CustomerFields>): string;
    buildCustomerDelete(listID: string): string;
    buildVendorAdd(fields: VendorFields): string;
    buildVendorQuery(filter?: QueryFilter): string;
    buildItemAdd(fields: ItemFields): string;
    buildItemQuery(filter?: QueryFilter): string;
    buildInvoiceAdd(fields: InvoiceFields): string;
    buildInvoiceQuery(filter?: QueryFilter): string;
    buildReceivePayment(fields: ReceivePaymentFields): string;
    buildPaymentQuery(filter?: QueryFilter): string;
    buildReportQuery(options: ReportQueryOptions): string;
    parseResponse(xml: string): Promise<QBXMLParseResult[]>;
    static translateError(statusCode: number, message: string): import("./types").QBError;
}
//# sourceMappingURL=index.d.ts.map