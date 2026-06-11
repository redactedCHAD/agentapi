"use strict";
// packages/qbxml-lib/src/index.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuickBooksClient = exports.QBXMLParser = exports.QBXMLBuilder = void 0;
var builder_1 = require("./builder");
Object.defineProperty(exports, "QBXMLBuilder", { enumerable: true, get: function () { return builder_1.QBXMLBuilder; } });
var parser_1 = require("./parser");
Object.defineProperty(exports, "QBXMLParser", { enumerable: true, get: function () { return parser_1.QBXMLParser; } });
const builder_2 = require("./builder");
const parser_2 = require("./parser");
/**
 * High-level QuickBooks Desktop client.
 * Translates method calls → qbXML → response → JSON.
 */
class QuickBooksClient {
    constructor(options) {
        this.builder = new builder_2.QBXMLBuilder(options);
        this.parser = new parser_2.QBXMLParser();
    }
    // ── Customers ──
    buildCustomerAdd(fields) {
        return this.builder.build([{
                entity: 'Customer', operation: 'Add', fields,
                requestID: `customer-add-${Date.now()}`,
            }]);
    }
    buildCustomerQuery(filter) {
        return this.builder.build([{
                entity: 'Customer', operation: 'Query', filter,
                requestID: `customer-query-${Date.now()}`,
            }]);
    }
    buildCustomerMod(listID, fields) {
        return this.builder.build([{
                entity: 'Customer', operation: 'Mod', fields: { ...fields, ListID: listID },
                requestID: `customer-mod-${Date.now()}`,
                ListID: listID,
            }]);
    }
    buildCustomerDelete(listID) {
        return this.builder.build([{
                entity: 'Customer', operation: 'Delete', ListID: listID,
                requestID: `customer-del-${Date.now()}`,
            }]);
    }
    // ── Vendors ──
    buildVendorAdd(fields) {
        return this.builder.build([{
                entity: 'Vendor', operation: 'Add', fields,
                requestID: `vendor-add-${Date.now()}`,
            }]);
    }
    buildVendorQuery(filter) {
        return this.builder.build([{
                entity: 'Vendor', operation: 'Query', filter,
                requestID: `vendor-query-${Date.now()}`,
            }]);
    }
    // ── Items ──
    buildItemAdd(fields) {
        return this.builder.build([{
                entity: 'Item', operation: 'Add', fields,
                requestID: `item-add-${Date.now()}`,
            }]);
    }
    buildItemQuery(filter) {
        return this.builder.build([{
                entity: 'Item', operation: 'Query', filter,
                requestID: `item-query-${Date.now()}`,
            }]);
    }
    // ── Invoices ──
    buildInvoiceAdd(fields) {
        return this.builder.build([{
                entity: 'Invoice', operation: 'Add', fields,
                requestID: `invoice-add-${Date.now()}`,
            }]);
    }
    buildInvoiceQuery(filter) {
        return this.builder.build([{
                entity: 'Invoice', operation: 'Query', filter,
                requestID: `invoice-query-${Date.now()}`,
            }]);
    }
    // ── Payments ──
    buildReceivePayment(fields) {
        return this.builder.build([{
                entity: 'ReceivePayment', operation: 'Add', fields,
                requestID: `payment-add-${Date.now()}`,
            }]);
    }
    buildPaymentQuery(filter) {
        return this.builder.build([{
                entity: 'ReceivePayment', operation: 'Query', filter,
                requestID: `payment-query-${Date.now()}`,
            }]);
    }
    // ── Reports ──
    buildReportQuery(options) {
        return this.builder.build([{
                entity: 'Report', operation: 'Report', filter: options,
                requestID: `report-${Date.now()}`,
            }]);
    }
    // ── Parse Response ──
    async parseResponse(xml) {
        return this.parser.parse(xml);
    }
    static translateError(statusCode, message) {
        return parser_2.QBXMLParser.translateError(statusCode, message);
    }
}
exports.QuickBooksClient = QuickBooksClient;
//# sourceMappingURL=index.js.map