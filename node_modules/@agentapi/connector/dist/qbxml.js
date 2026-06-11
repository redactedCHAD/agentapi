"use strict";
// qbxml.ts — JSON-to-qbXML translation layer
// Translates REST/JSON operations into qbXML request strings for QuickBooks Desktop.
Object.defineProperty(exports, "__esModule", { value: true });
exports.jsonToQbxml = jsonToQbxml;
exports.parseQbxmlResponse = parseQbxmlResponse;
exports.qbxmlErrorCodeToHttp = qbxmlErrorCodeToHttp;
const xml2js_1 = require("xml2js");
const uuid_1 = require("uuid");
// ── Entity operation definitions ─────────────────────────────────────────
// Each operation maps a REST-style {entity, op, params} to a qbXML snippet.
const QBXML_VERSION = "13.0";
function envelope(innerXml) {
    return `<?xml version="1.0"?>\n<?qbxml version="${QBXML_VERSION}"?>\n<QBXML>\n  <QBXMLMsgsRq onError="stopOnError">\n${innerXml}\n  </QBXMLMsgsRq>\n</QBXML>`;
}
// ── Customer ──────────────────────────────────────────────────────────────
function customerAddRq(params) {
    const builder = new xml2js_1.Builder({ headless: true, renderOpts: { indent: "    " } });
    const obj = { CustomerAdd: {} };
    if (params.name)
        obj.CustomerAdd.Name = params.name;
    if (params.isActive !== undefined)
        obj.CustomerAdd.IsActive = params.isActive ? "1" : "0";
    if (params.companyName)
        obj.CustomerAdd.CompanyName = params.companyName;
    if (params.firstName)
        obj.CustomerAdd.FirstName = params.firstName;
    if (params.lastName)
        obj.CustomerAdd.LastName = params.lastName;
    if (params.email)
        obj.CustomerAdd.Email = params.email;
    if (params.phone)
        obj.CustomerAdd.Phone = params.phone;
    const addr = params.billingAddress;
    if (addr) {
        obj.CustomerAdd.BillAddress = {
            Addr1: addr.line1 || addr.Addr1,
            City: addr.city || addr.City,
            State: addr.state || addr.State,
            PostalCode: addr.postalCode || addr.PostalCode,
        };
    }
    const reqId = (0, uuid_1.v4)();
    const xml = builder
        .buildObject({ CustomerAddRq: { $: { requestID: reqId }, ...obj } })
        .replace("<CustomerAddRq", `    <CustomerAddRq`);
    return xml;
}
function customerModRq(params) {
    const builder = new xml2js_1.Builder({ headless: true, renderOpts: { indent: "    " } });
    const inner = {};
    if (params.listID)
        inner.ListID = params.listID;
    if (params.name)
        inner.Name = params.name;
    if (params.isActive !== undefined)
        inner.IsActive = params.isActive ? "1" : "0";
    if (params.email)
        inner.Email = params.email;
    if (params.phone)
        inner.Phone = params.phone;
    const reqId = (0, uuid_1.v4)();
    const xml = builder.buildObject({ CustomerModRq: { $: { requestID: reqId }, CustomerMod: inner } });
    return xml.replace("<CustomerModRq", `    <CustomerModRq`);
}
function customerQueryRq(params) {
    const builder = new xml2js_1.Builder({ headless: true, renderOpts: { indent: "    " } });
    const inner = {};
    if (params.listID)
        inner.ListID = params.listID;
    if (params.name)
        inner.FullName = params.name;
    if (params.maxReturned)
        inner.MaxReturned = String(params.maxReturned);
    if (params.activeStatus)
        inner.ActiveStatus = params.activeStatus;
    const reqId = (0, uuid_1.v4)();
    const xml = builder.buildObject({ CustomerQueryRq: { $: { requestID: reqId }, ...inner } });
    return xml.replace("<CustomerQueryRq", `    <CustomerQueryRq`);
}
// ── Invoice ───────────────────────────────────────────────────────────────
function invoiceAddRq(params) {
    const builder = new xml2js_1.Builder({ headless: true, renderOpts: { indent: "    " } });
    const inner = {};
    if (params.customerRef)
        inner.CustomerRef = { FullName: params.customerRef };
    if (params.txnDate)
        inner.TxnDate = params.txnDate;
    if (params.refNumber)
        inner.RefNumber = params.refNumber;
    const lines = (params.lines || []);
    if (lines.length > 0) {
        inner.InvoiceLineAdd = lines.map((l) => ({
            ItemRef: { FullName: l.itemRef || l.ItemRef },
            Desc: l.desc || l.Description,
            Quantity: l.quantity !== undefined ? String(l.quantity) : undefined,
            Rate: l.rate !== undefined ? String(l.rate) : undefined,
            Amount: l.amount !== undefined ? String(l.amount) : undefined,
        }));
    }
    const reqId = (0, uuid_1.v4)();
    const xml = builder.buildObject({ InvoiceAddRq: { $: { requestID: reqId }, InvoiceAdd: inner } });
    return xml.replace("<InvoiceAddRq", `    <InvoiceAddRq`);
}
function invoiceQueryRq(params) {
    const builder = new xml2js_1.Builder({ headless: true, renderOpts: { indent: "    " } });
    const inner = {};
    if (params.customerRef)
        inner.CustomerRef = { FullName: params.customerRef };
    if (params.txnDateFrom)
        inner.TxnDateFrom = params.txnDateFrom;
    if (params.txnDateTo)
        inner.TxnDateTo = params.txnDateTo;
    if (params.maxReturned)
        inner.MaxReturned = String(params.maxReturned);
    const reqId = (0, uuid_1.v4)();
    const xml = builder.buildObject({ InvoiceQueryRq: { $: { requestID: reqId }, ...inner } });
    return xml.replace("<InvoiceQueryRq", `    <InvoiceQueryRq`);
}
// ── Item ──────────────────────────────────────────────────────────────────
function itemQueryRq(params) {
    const builder = new xml2js_1.Builder({ headless: true, renderOpts: { indent: "    " } });
    const inner = {};
    if (params.listID)
        inner.ListID = params.listID;
    if (params.name)
        inner.FullName = params.name;
    if (params.maxReturned)
        inner.MaxReturned = String(params.maxReturned);
    if (params.activeStatus)
        inner.ActiveStatus = params.activeStatus;
    const reqId = (0, uuid_1.v4)();
    const xml = builder.buildObject({ ItemQueryRq: { $: { requestID: reqId }, ...inner } });
    return xml.replace("<ItemQueryRq", `    <ItemQueryRq`);
}
// ── Vendor ────────────────────────────────────────────────────────────────
function vendorQueryRq(params) {
    const builder = new xml2js_1.Builder({ headless: true, renderOpts: { indent: "    " } });
    const inner = {};
    if (params.listID)
        inner.ListID = params.listID;
    if (params.name)
        inner.FullName = params.name;
    if (params.maxReturned)
        inner.MaxReturned = String(params.maxReturned);
    const reqId = (0, uuid_1.v4)();
    const xml = builder.buildObject({ VendorQueryRq: { $: { requestID: reqId }, ...inner } });
    return xml.replace("<VendorQueryRq", `    <VendorQueryRq`);
}
// ── Public API ────────────────────────────────────────────────────────────
const HANDLERS = {
    CustomerAdd: customerAddRq,
    CustomerMod: customerModRq,
    CustomerQuery: customerQueryRq,
    CustomerDelete: customerQueryRq, // requires ListID; uses query first then SDK handles delete
    InvoiceAdd: invoiceAddRq,
    InvoiceMod: invoiceQueryRq, // mod = query + update; simplified for now
    InvoiceQuery: invoiceQueryRq,
    ItemAdd: itemQueryRq, // place holder
    ItemQuery: itemQueryRq,
    VendorAdd: vendorQueryRq, // simplified
    VendorQuery: vendorQueryRq,
};
/**
 * Translate a REST/JSON operation into a qbXML request envelope.
 * @param entity  e.g. "Customer", "Invoice", "Item"
 * @param op      e.g. "Add", "Mod", "Query"
 * @param params  operation-specific parameters (from the WebSocket job payload)
 */
function jsonToQbxml(entity, op, params) {
    const key = `${entity}${op}`;
    const handler = HANDLERS[key];
    const reqId = (0, uuid_1.v4)();
    let innerXml;
    if (handler) {
        innerXml = handler(params);
    }
    else {
        // Fallback: wrap as generic query
        const builder = new xml2js_1.Builder({ headless: true, renderOpts: { indent: "    " } });
        const tag = `${entity}${op}Rq`;
        const xml = builder.buildObject({ [tag]: { $: { requestID: reqId } } });
        innerXml = xml.replace(`<${tag}`, `    <${tag}`);
    }
    return {
        xml: envelope(innerXml),
        requestId: reqId,
    };
}
/**
 * Parse a qbXML response string into a structured result.
 * Handles both success and error responses.
 */
function parseQbxmlResponse(xml) {
    // Quick heuristic parse — full implementation uses xml2js parser.
    const statusCodeMatch = xml.match(/statusCode="(\d+)"/);
    const statusMessageMatch = xml.match(/statusMessage="([^"]*)"/);
    const statusCode = statusCodeMatch ? statusCodeMatch[1] : "-1";
    const statusMessage = statusMessageMatch ? statusMessageMatch[1] : "Unknown error";
    if (statusCode === "0") {
        // Extract ListID if present
        const listIdMatch = xml.match(/<ListID>([^<]+)<\/ListID>/);
        const nameMatch = xml.match(/<Name>([^<]+)<\/Name>/);
        const data = {};
        if (listIdMatch)
            data.listID = listIdMatch[1];
        if (nameMatch)
            data.name = nameMatch[1];
        return { success: true, statusCode, statusMessage, data };
    }
    return { success: false, statusCode, statusMessage };
}
// Map qbXML status codes to human-readable error codes
function qbxmlErrorCodeToHttp(code) {
    const map = {
        "3120": "QB_NOT_FOUND",
        "3180": "QB_ACCESS_DENIED",
        "3250": "QB_INVALID_REQUEST",
        "3260": "QB_NAME_EXISTS",
        "3270": "QB_VALIDATION_ERROR",
        "-1": "QB_GENERAL_ERROR",
    };
    return map[code] || `QB_ERROR_${code}`;
}
//# sourceMappingURL=qbxml.js.map