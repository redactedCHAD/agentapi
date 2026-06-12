// packages/qbxml-lib/src/index.ts

export { QBXMLBuilder } from './builder';
export { QBXMLParser } from './parser';
export type {
  QBEntity, QBOperation, QBRequestOptions, QBWCCredentials,
  CustomerFields, VendorFields, ItemFields, InvoiceFields, ReceivePaymentFields,
  InvoiceLine, Address, EntityRef, QueryFilter, ReportQueryOptions, ReportType,
  QBXMLRequest, QBXMLSingleRequest, QBXMLParseResult, QBError, EntityFields,
} from './types';

import { QBXMLBuilder } from './builder';
import { QBXMLParser } from './parser';
import type {
  CustomerFields, VendorFields, ItemFields, InvoiceFields, ReceivePaymentFields,
  QueryFilter, ReportQueryOptions, QBXMLSingleRequest, QBXMLParseResult,
} from './types';

/**
 * High-level QuickBooks Desktop client.
 * Translates method calls → qbXML → response → JSON.
 */
export class QuickBooksClient {
  private builder: QBXMLBuilder;
  private parser: QBXMLParser;

  constructor(options?: { qbxmlVersion?: string }) {
    this.builder = new QBXMLBuilder(options);
    this.parser = new QBXMLParser();
  }

  // ── Customers ──

  buildCustomerAdd(fields: CustomerFields): string {
    return this.builder.build([{
      entity: 'Customer', operation: 'Add', fields,
      requestID: `customer-add-${Date.now()}`,
    }]);
  }

  buildCustomerQuery(filter?: QueryFilter): string {
    return this.builder.build([{
      entity: 'Customer', operation: 'Query', filter,
      requestID: `customer-query-${Date.now()}`,
    }]);
  }

  buildCustomerMod(listID: string, fields: Partial<CustomerFields>): string {
    return this.builder.build([{
      entity: 'Customer', operation: 'Mod', fields: { ...fields, ListID: listID } as CustomerFields,
      requestID: `customer-mod-${Date.now()}`,
      ListID: listID,
    }]);
  }

  buildCustomerDelete(listID: string): string {
    return this.builder.build([{
      entity: 'Customer', operation: 'Delete', ListID: listID,
      requestID: `customer-del-${Date.now()}`,
    }]);
  }

  // ── Vendors ──

  buildVendorAdd(fields: VendorFields): string {
    return this.builder.build([{
      entity: 'Vendor', operation: 'Add', fields,
      requestID: `vendor-add-${Date.now()}`,
    }]);
  }

  buildVendorQuery(filter?: QueryFilter): string {
    return this.builder.build([{
      entity: 'Vendor', operation: 'Query', filter,
      requestID: `vendor-query-${Date.now()}`,
    }]);
  }

  // ── Items ──

  buildItemAdd(fields: ItemFields): string {
    return this.builder.build([{
      entity: 'Item', operation: 'Add', fields,
      requestID: `item-add-${Date.now()}`,
    }]);
  }

  buildItemQuery(filter?: QueryFilter): string {
    return this.builder.build([{
      entity: 'Item', operation: 'Query', filter,
      requestID: `item-query-${Date.now()}`,
    }]);
  }

  // ── Invoices ──

  buildInvoiceAdd(fields: InvoiceFields): string {
    return this.builder.build([{
      entity: 'Invoice', operation: 'Add', fields,
      requestID: `invoice-add-${Date.now()}`,
    }]);
  }

  buildInvoiceQuery(filter?: QueryFilter): string {
    return this.builder.build([{
      entity: 'Invoice', operation: 'Query', filter,
      requestID: `invoice-query-${Date.now()}`,
    }]);
  }

  // ── Payments ──

  buildReceivePayment(fields: ReceivePaymentFields): string {
    return this.builder.build([{
      entity: 'ReceivePayment', operation: 'Add', fields,
      requestID: `payment-add-${Date.now()}`,
    }]);
  }

  buildPaymentQuery(filter?: QueryFilter): string {
    return this.builder.build([{
      entity: 'ReceivePayment', operation: 'Query', filter,
      requestID: `payment-query-${Date.now()}`,
    }]);
  }

  // ── Reports ──

  buildReportQuery(options: ReportQueryOptions): string {
    return this.builder.build([{
      entity: 'Report' as any, operation: 'Report' as any, filter: options,
      requestID: `report-${Date.now()}`,
    }]);
  }

  // ── Parse Response ──

  async parseResponse(xml: string): Promise<QBXMLParseResult[]> {
    return this.parser.parse(xml);
  }

  static translateError(statusCode: number, message: string) {
    return QBXMLParser.translateError(statusCode, message);
  }
}
