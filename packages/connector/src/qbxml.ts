// qbxml.ts — JSON-to-qbXML translation layer

import { Builder } from "xml2js";
import { v4 as uuidv4 } from "uuid";

export interface QbxmlRequest { xml: string; requestId: string; }
export interface QbxmlParseResult { success: boolean; statusCode: string; statusMessage: string; data?: Record<string, unknown>; }

const QBXML_VERSION = "13.0";

function envelope(innerXml: string): string {
  return `<?xml version="1.0"?>\n<?qbxml version="${QBXML_VERSION}"?>\n<QBXML>\n  <QBXMLMsgsRq onError="stopOnError">\n${innerXml}\n  </QBXMLMsgsRq>\n</QBXML>`;
}

function customerAddRq(p: Record<string, unknown>): string {
  const b = new Builder({ headless: true, renderOpts: { indent: "    " } });
  const inner: Record<string, unknown> = {};
  if (p.name) inner.Name = p.name;
  if (p.isActive !== undefined) inner.IsActive = p.isActive ? "1" : "0";
  if (p.companyName) inner.CompanyName = p.companyName;
  if (p.firstName) inner.FirstName = p.firstName;
  if (p.lastName) inner.LastName = p.lastName;
  if (p.email) inner.Email = p.email;
  if (p.phone) inner.Phone = p.phone;
  const addr = p.billingAddress as Record<string, string> | undefined;
  if (addr) inner.BillAddress = { Addr1: addr.line1, City: addr.city, State: addr.state, PostalCode: addr.postalCode };
  const xml = b.buildObject({ CustomerAddRq: { $: { requestID: uuidv4() }, CustomerAdd: inner } });
  return xml.replace("<CustomerAddRq", "    <CustomerAddRq");
}

function customerQueryRq(p: Record<string, unknown>): string {
  const b = new Builder({ headless: true, renderOpts: { indent: "    " } });
  const inner: Record<string, unknown> = {};
  if (p.listID) inner.ListID = p.listID;
  if (p.name) inner.FullName = p.name;
  if (p.maxReturned) inner.MaxReturned = String(p.maxReturned);
  if (p.activeStatus) inner.ActiveStatus = p.activeStatus;
  const xml = b.buildObject({ CustomerQueryRq: { $: { requestID: uuidv4() }, ...inner } });
  return xml.replace("<CustomerQueryRq", "    <CustomerQueryRq");
}

function invoiceAddRq(p: Record<string, unknown>): string {
  const b = new Builder({ headless: true, renderOpts: { indent: "    " } });
  const inner: Record<string, unknown> = {};
  if (p.customerRef) inner.CustomerRef = { FullName: p.customerRef };
  if (p.txnDate) inner.TxnDate = p.txnDate;
  if (p.refNumber) inner.RefNumber = p.refNumber;
  const lines = (p.lines || []) as Array<Record<string, unknown>>;
  if (lines.length > 0) inner.InvoiceLineAdd = lines.map(l => ({
    ItemRef: { FullName: l.itemRef }, Desc: l.desc,
    Quantity: l.quantity !== undefined ? String(l.quantity) : undefined,
    Rate: l.rate !== undefined ? String(l.rate) : undefined,
    Amount: l.amount !== undefined ? String(l.amount) : undefined,
  }));
  const xml = b.buildObject({ InvoiceAddRq: { $: { requestID: uuidv4() }, InvoiceAdd: inner } });
  return xml.replace("<InvoiceAddRq", "    <InvoiceAddRq");
}

function invoiceQueryRq(p: Record<string, unknown>): string {
  const b = new Builder({ headless: true, renderOpts: { indent: "    " } });
  const inner: Record<string, unknown> = {};
  if (p.customerRef) inner.CustomerRef = { FullName: p.customerRef };
  if (p.maxReturned) inner.MaxReturned = String(p.maxReturned);
  const xml = b.buildObject({ InvoiceQueryRq: { $: { requestID: uuidv4() }, ...inner } });
  return xml.replace("<InvoiceQueryRq", "    <InvoiceQueryRq");
}

function itemQueryRq(p: Record<string, unknown>): string {
  const b = new Builder({ headless: true, renderOpts: { indent: "    " } });
  const inner: Record<string, unknown> = {};
  if (p.listID) inner.ListID = p.listID;
  if (p.name) inner.FullName = p.name;
  if (p.maxReturned) inner.MaxReturned = String(p.maxReturned);
  if (p.activeStatus) inner.ActiveStatus = p.activeStatus;
  const xml = b.buildObject({ ItemQueryRq: { $: { requestID: uuidv4() }, ...inner } });
  return xml.replace("<ItemQueryRq", "    <ItemQueryRq");
}

function vendorQueryRq(p: Record<string, unknown>): string {
  const b = new Builder({ headless: true, renderOpts: { indent: "    " } });
  const inner: Record<string, unknown> = {};
  if (p.listID) inner.ListID = p.listID;
  if (p.name) inner.FullName = p.name;
  if (p.maxReturned) inner.MaxReturned = String(p.maxReturned);
  const xml = b.buildObject({ VendorQueryRq: { $: { requestID: uuidv4() }, ...inner } });
  return xml.replace("<VendorQueryRq", "    <VendorQueryRq");
}

const HANDLERS: Record<string, (p: Record<string, unknown>) => string> = {
  CustomerAdd: customerAddRq, CustomerMod: customerQueryRq, CustomerQuery: customerQueryRq,
  CustomerDelete: customerQueryRq, InvoiceAdd: invoiceAddRq, InvoiceMod: invoiceQueryRq,
  InvoiceQuery: invoiceQueryRq, ItemAdd: itemQueryRq, ItemQuery: itemQueryRq,
  VendorAdd: vendorQueryRq, VendorQuery: vendorQueryRq,
};

export function jsonToQbxml(entity: string, op: string, params: Record<string, unknown>): QbxmlRequest {
  const key = `${entity}${op}`;
  const handler = HANDLERS[key];
  const reqId = uuidv4();
  let innerXml: string;
  if (handler) { innerXml = handler(params); }
  else {
    const b = new Builder({ headless: true, renderOpts: { indent: "    " } });
    const tag = `${entity}${op}Rq`;
    const xml = b.buildObject({ [tag]: { $: { requestID: reqId } } });
    innerXml = xml.replace(`<${tag}`, `    <${tag}`);
  }
  return { xml: envelope(innerXml), requestId: reqId };
}

export function parseQbxmlResponse(xml: string): QbxmlParseResult {
  const code = (xml.match(/statusCode="(\d+)"/) || [])[1] || "-1";
  const msg = (xml.match(/statusMessage="([^"]*)"/) || [])[1] || "Unknown error";
  if (code === "0") {
    const listId = (xml.match(/<ListID>([^<]+)<\/ListID>/) || [])[1];
    const name = (xml.match(/<Name>([^<]+)<\/Name>/) || [])[1];
    const data: Record<string, unknown> = {};
    if (listId) data.listID = listId;
    if (name) data.name = name;
    return { success: true, statusCode: code, statusMessage: msg, data };
  }
  return { success: false, statusCode: code, statusMessage: msg };
}

export function qbxmlErrorCodeToHttp(code: string): string {
  const m: Record<string, string> = { "3120": "QB_NOT_FOUND", "3180": "QB_ACCESS_DENIED", "3250": "QB_INVALID_REQUEST", "3260": "QB_NAME_EXISTS", "3270": "QB_VALIDATION_ERROR", "-1": "QB_GENERAL_ERROR" };
  return m[code] || `QB_ERROR_${code}`;
}
