"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// packages/qbxml-lib/tests/parser.test.ts
const src_1 = require("../src");
describe('QBXMLParser', () => {
    const parser = new src_1.QBXMLParser();
    test('parses CustomerAdd response', async () => {
        const xml = `<?xml version="1.0"?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRs>
    <CustomerAddRs requestID="1" statusCode="0" statusMessage="Status OK">
      <CustomerRet>
        <ListID>80000001-1234567890</ListID>
        <TimeCreated>2026-06-15T10:30:00</TimeCreated>
        <TimeModified>2026-06-15T10:30:00</TimeModified>
        <Name>Acme Corp</Name>
        <IsActive>true</IsActive>
        <Email>john@acme.com</Email>
      </CustomerRet>
    </CustomerAddRs>
  </QBXMLMsgsRs>
</QBXML>`;
        const results = await parser.parse(xml);
        expect(results).toHaveLength(1);
        expect(results[0].success).toBe(true);
        expect(results[0].statusCode).toBe(0);
        expect(results[0].data).toMatchObject({
            ListID: '80000001-1234567890',
            Name: 'Acme Corp',
            Email: 'john@acme.com',
        });
    });
    test('parses CustomerQuery response with multiple records', async () => {
        const xml = `<?xml version="1.0"?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRs>
    <CustomerQueryRs requestID="1" statusCode="0" statusMessage="Status OK">
      <CustomerRet>
        <ListID>80000001-1234567890</ListID>
        <Name>Acme Corp</Name>
        <IsActive>true</IsActive>
      </CustomerRet>
      <CustomerRet>
        <ListID>80000002-9876543210</ListID>
        <Name>Beta LLC</Name>
        <IsActive>true</IsActive>
      </CustomerRet>
    </CustomerQueryRs>
  </QBXMLMsgsRs>
</QBXML>`;
        const results = await parser.parse(xml);
        expect(results).toHaveLength(1);
        expect(Array.isArray(results[0].data)).toBe(true);
        expect(results[0].data).toHaveLength(2);
    });
    test('parses error response', async () => {
        const xml = `<?xml version="1.0"?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRs>
    <CustomerAddRs requestID="1" statusCode="3260" statusMessage="Name already exists">
    </CustomerAddRs>
  </QBXMLMsgsRs>
</QBXML>`;
        const results = await parser.parse(xml);
        expect(results[0].success).toBe(false);
        expect(results[0].statusCode).toBe(3260);
        expect(results[0].statusMessage).toBe('Name already exists');
    });
});
describe('QBXMLParser.translateError', () => {
    test.each([
        [0, 'OK', 200, 'OK'],
        [3120, 'Not found', 404, 'QB_NOT_FOUND'],
        [3180, 'Access denied', 403, 'QB_ACCESS_DENIED'],
        [3250, 'Invalid request', 422, 'QB_INVALID_REQUEST'],
        [3260, 'Name already exists', 409, 'QB_NAME_EXISTS'],
        [3270, 'Validation error', 422, 'QB_VALIDATION_ERROR'],
        [-1, 'General error', 502, 'QB_GENERAL_ERROR'],
        [9999, 'Unknown', 502, 'QB_UNKNOWN_ERROR'],
    ])('translateError(%i, "%s") → http %i, code %s', (status, msg, http, code) => {
        const err = src_1.QBXMLParser.translateError(status, msg);
        expect(err.httpStatus).toBe(http);
        expect(err.code).toBe(code);
        expect(err.statusCode).toBe(status);
    });
});
describe('Round-trip: XML → parse → verify', () => {
    let qb;
    beforeEach(() => {
        qb = new src_1.QuickBooksClient();
    });
    test('CustomerAdd XML parses back correctly', () => {
        // Note: This tests the builder output format is parse-compatible
        const xml = qb.buildCustomerAdd({
            Name: 'Round Trip Test',
            IsActive: true,
            Email: 'test@example.com',
        });
        // Verify the XML contains expected structure (not full parse — that requires QB response format)
        expect(xml).toContain('<CustomerAddRq');
        expect(xml).toContain('<Name>Round Trip Test</Name>');
        expect(xml).toContain('<IsActive>1</IsActive>');
        expect(xml).toContain('<Email>test@example.com</Email>');
    });
    test('InvoiceAdd XML has correct structure', () => {
        const xml = qb.buildInvoiceAdd({
            CustomerRef: { FullName: 'Test Customer' },
            LineItems: [{
                    ItemRef: { FullName: 'Service Item' },
                    Quantity: 5,
                    Rate: 100,
                }],
        });
        expect(xml).toContain('<InvoiceAddRq');
        expect(xml).toContain('<CustomerRef>');
        expect(xml).toContain('<FullName>Test Customer</FullName>');
        expect(xml).toContain('<InvoiceLineAdd>');
        expect(xml).toContain('<Quantity>5</Quantity>');
        expect(xml).toContain('<Rate>100</Rate>');
    });
});
//# sourceMappingURL=parser.test.js.map