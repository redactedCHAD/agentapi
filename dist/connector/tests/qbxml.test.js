"use strict";
// qbxml.test.ts — unit tests for the JSON→qbXML translation layer
Object.defineProperty(exports, "__esModule", { value: true });
const qbxml_1 = require("../src/qbxml");
describe("jsonToQbxml", () => {
    test("CustomerAdd produces valid qbXML envelope", () => {
        const result = (0, qbxml_1.jsonToQbxml)("Customer", "Add", {
            name: "Acme Corp",
            isActive: true,
            email: "billing@acme.com",
        });
        expect(result.xml).toContain("<?xml version=\"1.0\"?>");
        expect(result.xml).toContain("<?qbxml version=\"13.0\"?>");
        expect(result.xml).toContain("<QBXML>");
        expect(result.xml).toContain("<CustomerAddRq");
        expect(result.xml).toContain("<Name>Acme Corp</Name>");
        expect(result.xml).toContain("<IsActive>1</IsActive>");
        expect(result.xml).toContain("<Email>billing@acme.com</Email>");
        expect(result.requestId).toBeTruthy();
    });
    test("CustomerAdd with billing address", () => {
        const result = (0, qbxml_1.jsonToQbxml)("Customer", "Add", {
            name: "Joe",
            billingAddress: { line1: "123 Main St", city: "SF", state: "CA", postalCode: "94105" },
        });
        expect(result.xml).toContain("<Addr1>123 Main St</Addr1>");
        expect(result.xml).toContain("<City>SF</City>");
        expect(result.xml).toContain("<State>CA</State>");
        expect(result.xml).toContain("<PostalCode>94105</PostalCode>");
    });
    test("InvoiceAdd with line items", () => {
        const result = (0, qbxml_1.jsonToQbxml)("Invoice", "Add", {
            customerRef: "Joe Customer",
            txnDate: "2026-06-15",
            refNumber: "INV-001",
            lines: [
                { itemRef: "Consulting", desc: "Strategy", quantity: 10, rate: 150 },
                { itemRef: "Travel", desc: "Travel expenses", amount: 250 },
            ],
        });
        expect(result.xml).toContain("<InvoiceAddRq");
        expect(result.xml).toContain("<FullName>Joe Customer</FullName>");
        expect(result.xml).toContain("<RefNumber>INV-001</RefNumber>");
        expect(result.xml).toContain("<FullName>Consulting</FullName>");
        expect(result.xml).toContain("<Quantity>10</Quantity>");
        expect(result.xml).toContain("<Rate>150</Rate>");
    });
    test("CustomerQuery with filters", () => {
        const result = (0, qbxml_1.jsonToQbxml)("Customer", "Query", {
            name: "Acme",
            maxReturned: 50,
            activeStatus: "ActiveOnly",
        });
        expect(result.xml).toContain("<CustomerQueryRq");
        expect(result.xml).toContain("<FullName>Acme</FullName>");
        expect(result.xml).toContain("<MaxReturned>50</MaxReturned>");
        expect(result.xml).toContain("<ActiveStatus>ActiveOnly</ActiveStatus>");
    });
    test("ItemQuery basic", () => {
        const result = (0, qbxml_1.jsonToQbxml)("Item", "Query", { maxReturned: 100 });
        expect(result.xml).toContain("<ItemQueryRq");
        expect(result.xml).toContain("<MaxReturned>100</MaxReturned>");
    });
});
describe("parseQbxmlResponse", () => {
    test("parses success response", () => {
        const xml = `<?xml version="1.0"?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRs>
    <CustomerAddRs requestID="1" statusCode="0" statusSeverity="Info" statusMessage="Status OK">
      <CustomerRet>
        <ListID>80000001-1234567890</ListID>
        <Name>Acme Corp</Name>
      </CustomerRet>
    </CustomerAddRs>
  </QBXMLMsgsRs>
</QBXML>`;
        const result = (0, qbxml_1.parseQbxmlResponse)(xml);
        expect(result.success).toBe(true);
        expect(result.statusCode).toBe("0");
        expect(result.data?.listID).toBe("80000001-1234567890");
        expect(result.data?.name).toBe("Acme Corp");
    });
    test("parses error response", () => {
        const xml = `<?xml version="1.0"?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRs>
    <CustomerAddRs requestID="1" statusCode="3260" statusSeverity="Error" statusMessage="Name already exists">
    </CustomerAddRs>
  </QBXMLMsgsRs>
</QBXML>`;
        const result = (0, qbxml_1.parseQbxmlResponse)(xml);
        expect(result.success).toBe(false);
        expect(result.statusCode).toBe("3260");
    });
});
describe("qbxmlErrorCodeToHttp", () => {
    test("maps known codes", () => {
        expect((0, qbxml_1.qbxmlErrorCodeToHttp)("3120")).toBe("QB_NOT_FOUND");
        expect((0, qbxml_1.qbxmlErrorCodeToHttp)("3180")).toBe("QB_ACCESS_DENIED");
        expect((0, qbxml_1.qbxmlErrorCodeToHttp)("3250")).toBe("QB_INVALID_REQUEST");
        expect((0, qbxml_1.qbxmlErrorCodeToHttp)("3260")).toBe("QB_NAME_EXISTS");
        expect((0, qbxml_1.qbxmlErrorCodeToHttp)("3270")).toBe("QB_VALIDATION_ERROR");
        expect((0, qbxml_1.qbxmlErrorCodeToHttp)("-1")).toBe("QB_GENERAL_ERROR");
    });
    test("maps unknown codes", () => {
        expect((0, qbxml_1.qbxmlErrorCodeToHttp)("9999")).toBe("QB_ERROR_9999");
    });
});
//# sourceMappingURL=qbxml.test.js.map