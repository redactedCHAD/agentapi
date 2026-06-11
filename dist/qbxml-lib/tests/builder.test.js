"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// packages/qbxml-lib/tests/builder.test.ts
const src_1 = require("../src");
describe('QuickBooksClient', () => {
    let qb;
    beforeEach(() => {
        qb = new src_1.QuickBooksClient();
    });
    describe('CustomerAdd', () => {
        test('generates valid qbXML for a basic customer', () => {
            const xml = qb.buildCustomerAdd({
                Name: 'Acme Corp',
                IsActive: true,
                CompanyName: 'Acme Corporation',
                FirstName: 'John',
                LastName: 'Doe',
                Email: 'john@acme.com',
                Phone: '650-555-0100',
            });
            expect(xml).toContain('<?xml version="1.0"?>');
            expect(xml).toContain('<?qbxml version="13.0"?>');
            expect(xml).toContain('<CustomerAddRq');
            expect(xml).toContain('<CustomerAdd>');
            expect(xml).toContain('<Name>Acme Corp</Name>');
            expect(xml).toContain('<IsActive>1</IsActive>');
            expect(xml).toContain('<CompanyName>Acme Corporation</CompanyName>');
            expect(xml).toContain('<FirstName>John</FirstName>');
            expect(xml).toContain('<LastName>Doe</LastName>');
            expect(xml).toContain('<Email>john@acme.com</Email>');
            expect(xml).toContain('<Phone>650-555-0100</Phone>');
            expect(xml).toContain('onError="stopOnError"');
        });
        test('includes address block', () => {
            const xml = qb.buildCustomerAdd({
                Name: 'Test Co',
                BillAddress: {
                    Addr1: '123 Main St',
                    City: 'San Francisco',
                    State: 'CA',
                    PostalCode: '94105',
                },
            });
            expect(xml).toContain('<BillAddress>');
            expect(xml).toContain('<Addr1>123 Main St</Addr1>');
            expect(xml).toContain('<City>San Francisco</City>');
            expect(xml).toContain('<State>CA</State>');
            expect(xml).toContain('<PostalCode>94105</PostalCode>');
        });
        test('escapes XML special characters', () => {
            const xml = qb.buildCustomerAdd({
                Name: 'Smith & Sons <LLC>',
            });
            expect(xml).toContain('Smith &amp; Sons &lt;LLC&gt;');
            expect(xml).not.toContain('Smith & Sons <LLC>');
        });
        test('includes entity reference by name', () => {
            const xml = qb.buildCustomerAdd({
                Name: 'Sub Customer',
                ParentRef: { FullName: 'Parent Customer' },
            });
            expect(xml).toContain('<ParentRef>');
            expect(xml).toContain('<FullName>Parent Customer</FullName>');
        });
    });
    describe('CustomerQuery', () => {
        test('generates query with no filter', () => {
            const xml = qb.buildCustomerQuery();
            expect(xml).toContain('<CustomerQueryRq');
            expect(xml).toContain('<CustomerQuery>');
        });
        test('generates query with filters', () => {
            const xml = qb.buildCustomerQuery({
                MaxReturned: 100,
                ActiveStatus: 'ActiveOnly',
                FromModifiedDate: '2026-01-01',
            });
            expect(xml).toContain('<MaxReturned>100</MaxReturned>');
            expect(xml).toContain('<ActiveStatus>ActiveOnly</ActiveStatus>');
            expect(xml).toContain('<FromModifiedDate>2026-01-01</FromModifiedDate>');
        });
    });
    describe('InvoiceAdd', () => {
        test('generates invoice with line items', () => {
            const xml = qb.buildInvoiceAdd({
                CustomerRef: { FullName: 'Acme Corp' },
                TxnDate: '2026-06-15',
                RefNumber: 'INV-001',
                LineItems: [
                    {
                        ItemRef: { FullName: 'Consulting' },
                        Desc: 'Strategy consulting',
                        Quantity: 10,
                        Rate: 150.00,
                    },
                    {
                        ItemRef: { FullName: 'Travel' },
                        Desc: 'Travel expenses',
                        Amount: 250.00,
                    },
                ],
            });
            expect(xml).toContain('<InvoiceAddRq');
            expect(xml).toContain('<CustomerRef>');
            expect(xml).toContain('<FullName>Acme Corp</FullName>');
            expect(xml).toContain('<TxnDate>2026-06-15</TxnDate>');
            expect(xml).toContain('<RefNumber>INV-001</RefNumber>');
            expect(xml).toContain('<InvoiceLineAdd>');
            expect(xml).toContain('<ItemRef>');
            expect(xml).toContain('<Desc>Strategy consulting</Desc>');
            expect(xml).toContain('<Quantity>10</Quantity>');
            expect(xml).toContain('<Rate>150</Rate>');
            expect(xml).toContain('<Desc>Travel expenses</Desc>');
            expect(xml).toContain('<Amount>250</Amount>');
        });
    });
    describe('VendorAdd', () => {
        test('generates vendor add request', () => {
            const xml = qb.buildVendorAdd({
                Name: 'Office Supplies Co',
                CompanyName: 'Office Supplies Co',
                FirstName: 'Jane',
                LastName: 'Smith',
                Email: 'jane@officesupplies.com',
                IsActive: true,
            });
            expect(xml).toContain('<VendorAddRq');
            expect(xml).toContain('<Name>Office Supplies Co</Name>');
            expect(xml).toContain('<IsActive>1</IsActive>');
        });
    });
    describe('ItemAdd', () => {
        test('generates service item', () => {
            const xml = qb.buildItemAdd({
                Name: 'Consulting Services',
                Type: 'Service',
                SalesPrice: 200.00,
                IncomeAccountRef: { FullName: 'Service Revenue' },
            });
            expect(xml).toContain('<ItemServiceAdd>');
            expect(xml).toContain('<Name>Consulting Services</Name>');
            expect(xml).toContain('<SalesPrice>200</SalesPrice>');
            expect(xml).toContain('<IncomeAccountRef>');
        });
        test('generates inventory item', () => {
            const xml = qb.buildItemAdd({
                Name: 'Widget A',
                Type: 'Inventory',
                SalesPrice: 49.99,
                QuantityOnHand: 500,
                COGSAccountRef: { FullName: 'Cost of Goods Sold' },
                AssetAccountRef: { FullName: 'Inventory Asset' },
            });
            expect(xml).toContain('<ItemInventoryAdd>');
            expect(xml).toContain('<QuantityOnHand>500</QuantityOnHand>');
            expect(xml).toContain('<COGSAccountRef>');
            expect(xml).toContain('<AssetAccountRef>');
        });
    });
    describe('ReceivePayment', () => {
        test('generates payment with applied invoices', () => {
            const xml = qb.buildReceivePayment({
                CustomerRef: { FullName: 'Acme Corp' },
                TotalAmount: 1500.00,
                TxnDate: '2026-06-20',
                AppliedToTxn: [
                    { TxnID: 'ABC-123', PaymentAmount: 1500.00 },
                ],
            });
            expect(xml).toContain('<ReceivePaymentAddRq');
            expect(xml).toContain('<TotalAmount>1500</TotalAmount>');
            expect(xml).toContain('<AppliedToTxnAdd>');
            expect(xml).toContain('<TxnID>ABC-123</TxnID>');
            expect(xml).toContain('<PaymentAmount>1500</PaymentAmount>');
        });
    });
    describe('CustomerDelete', () => {
        test('generates delete by ListID', () => {
            const xml = qb.buildCustomerDelete('80000001-1234567890');
            expect(xml).toContain('<CustomerDeleteRq');
            expect(xml).toContain('<ListID>80000001-1234567890</ListID>');
        });
    });
});
//# sourceMappingURL=builder.test.js.map