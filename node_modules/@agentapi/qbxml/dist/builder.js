"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QBXMLBuilder = void 0;
// packages/qbxml-lib/src/builder.ts
const uuid_1 = require("uuid");
/**
 * Builds qbXML request strings from structured JSON objects.
 * This is the core translation layer: REST/JSON → qbXML.
 */
class QBXMLBuilder {
    constructor(options) {
        this.qbxmlVersion = options?.qbxmlVersion ?? '13.0';
        this.onError = options?.onError ?? 'stopOnError';
    }
    /**
     * Build a complete qbXML request envelope from one or more operations.
     */
    build(requests) {
        const xmlRequests = requests.map(r => this.buildSingleRequest(r));
        return `<?xml version="1.0"?>\n<?qbxml version="${this.qbxmlVersion}"?>\n<QBXML>\n  <QBXMLMsgsRq onError="${this.onError}">\n${xmlRequests.join('\n')}\n  </QBXMLMsgsRq>\n</QBXML>`;
    }
    /**
     * Build a single request element.
     */
    buildSingleRequest(req) {
        const rqTag = `${req.entity}${req.operation}Rq`;
        const idAttr = ` requestID="${req.requestID ?? (0, uuid_1.v4)()}"`;
        if (req.operation === 'Query') {
            return this.buildQueryRequest(rqTag, idAttr, req);
        }
        if (req.operation === 'Report') {
            return this.buildReportRequest(rqTag, idAttr, req);
        }
        if (req.operation === 'Delete') {
            return this.buildDeleteRequest(rqTag, idAttr, req);
        }
        // Add / Mod
        return this.buildMutationRequest(rqTag, idAttr, req);
    }
    buildQueryRequest(rqTag, idAttr, req) {
        const filter = req.filter;
        const innerTag = `${req.entity}${req.operation}`;
        const filterXml = this.buildFilter(filter);
        return `    <${rqTag}${idAttr}>\n      <${innerTag}${filterXml}>\n      </${innerTag}>\n    </${rqTag}>`;
    }
    buildReportRequest(rqTag, idAttr, req) {
        const opts = req.filter;
        if (!opts)
            throw new Error('ReportQueryOptions required for Report operation');
        const innerTag = `GeneralSummaryReportQuery`;
        const dateMacro = opts.DateMacro ? `<DateMacro>${opts.DateMacro}</DateMacro>` : '';
        const fromDate = opts.FromReportDate ? `<FromReportDate>${opts.FromReportDate}</FromReportDate>` : '';
        const toDate = opts.ToReportDate ? `<ToReportDate>${opts.ToReportDate}</ToReportDate>` : '';
        const summarizeBy = opts.SummarizeRowsBy ? `<SummarizeRowsBy>${opts.SummarizeRowsBy}</SummarizeRowsBy>` : '';
        return `    <${rqTag}${idAttr}>\n      <${innerTag}>\n        <ReportType>${opts.ReportType}</ReportType>\n        ${dateMacro}${fromDate}${toDate}${summarizeBy}\n      </${innerTag}>\n    </${rqTag}>`;
    }
    buildDeleteRequest(rqTag, idAttr, req) {
        const txnTypeMap = {
            Invoice: 'TxnDel', SalesReceipt: 'TxnDel', Bill: 'TxnDel',
            ReceivePayment: 'TxnDel', PurchaseOrder: 'TxnDel', Estimate: 'TxnDel',
            Customer: 'ListDel', Vendor: 'ListDel', Item: 'ListDel', Account: 'ListDel',
        };
        const delTag = txnTypeMap[req.entity] ?? 'ListDel';
        const idField = delTag === 'TxnDel' ? 'TxnID' : 'ListID';
        return `    <${rqTag}${idAttr}>\n      <${delTag}>\n        <${idField}>${req.ListID}</${idField}>\n      </${delTag}>\n    </${rqTag}>`;
    }
    buildMutationRequest(rqTag, idAttr, req) {
        const innerTag = `${req.entity}${req.operation}`;
        const fieldsXml = this.buildFields(req.entity, req.fields ?? {});
        return `    <${rqTag}${idAttr}>\n      <${innerTag}>\n${fieldsXml}\n      </${innerTag}>\n    </${rqTag}>`;
    }
    buildFilter(filter) {
        if (!filter)
            return '';
        const parts = [];
        if (filter.MaxReturned)
            parts.push(`<MaxReturned>${filter.MaxReturned}</MaxReturned>`);
        if (filter.ActiveStatus)
            parts.push(`<ActiveStatus>${filter.ActiveStatus}</ActiveStatus>`);
        if (filter.FromModifiedDate)
            parts.push(`<FromModifiedDate>${filter.FromModifiedDate}</FromModifiedDate>`);
        if (filter.ToModifiedDate)
            parts.push(`<ToModifiedDate>${filter.ToModifiedDate}</ToModifiedDate>`);
        if (filter.FullName)
            parts.push(`<FullName>${this.escapeXml(filter.FullName)}</FullName>`);
        if (filter.ListID)
            parts.push(`<ListID>${filter.ListID}</ListID>`);
        if (filter.IncludeRetired !== undefined)
            parts.push(`<IncludeRetired>${filter.IncludeRetired}</IncludeRetired>`);
        if (filter.OwnerID)
            parts.push(`<OwnerID>${filter.OwnerID}</OwnerID>`);
        return parts.length > 0 ? '\n        ' + parts.join('\n        ') + '\n      ' : '';
    }
    buildFields(entity, fields) {
        switch (entity) {
            case 'Customer': return this.buildCustomerFields(fields);
            case 'Vendor': return this.buildVendorFields(fields);
            case 'Item': return this.buildItemFields(fields);
            case 'Invoice': return this.buildInvoiceFields(fields);
            case 'ReceivePayment': return this.buildPaymentFields(fields);
            default: return this.buildGenericFields(fields);
        }
    }
    buildCustomerFields(f) {
        const lines = [];
        if (f.Name)
            lines.push(`        <Name>${this.escapeXml(f.Name)}</Name>`);
        if (f.IsActive !== undefined)
            lines.push(`        <IsActive>${f.IsActive ? '1' : '0'}</IsActive>`);
        if (f.CompanyName)
            lines.push(`        <CompanyName>${this.escapeXml(f.CompanyName)}</CompanyName>`);
        if (f.Salutation)
            lines.push(`        <Salutation>${this.escapeXml(f.Salutation)}</Salutation>`);
        if (f.FirstName)
            lines.push(`        <FirstName>${this.escapeXml(f.FirstName)}</FirstName>`);
        if (f.LastName)
            lines.push(`        <LastName>${this.escapeXml(f.LastName)}</LastName>`);
        if (f.Phone)
            lines.push(`        <Phone>${this.escapeXml(f.Phone)}</Phone>`);
        if (f.Email)
            lines.push(`        <Email>${this.escapeXml(f.Email)}</Email>`);
        if (f.AccountNumber)
            lines.push(`        <AccountNumber>${f.AccountNumber}</AccountNumber>`);
        if (f.CreditLimit !== undefined)
            lines.push(`        <CreditLimit>${f.CreditLimit}</CreditLimit>`);
        if (f.Notes)
            lines.push(`        <Notes>${this.escapeXml(f.Notes)}</Notes>`);
        if (f.BillAddress)
            lines.push(this.buildAddress(f.BillAddress, 'BillAddress'));
        if (f.ShipAddress)
            lines.push(this.buildAddress(f.ShipAddress, 'ShipAddress'));
        if (f.TermsRef)
            lines.push(this.buildEntityRef(f.TermsRef, 'TermsRef'));
        if (f.ParentRef)
            lines.push(this.buildEntityRef(f.ParentRef, 'ParentRef'));
        return lines.join('\n');
    }
    buildVendorFields(f) {
        const lines = [];
        if (f.Name)
            lines.push(`        <Name>${this.escapeXml(f.Name)}</Name>`);
        if (f.IsActive !== undefined)
            lines.push(`        <IsActive>${f.IsActive ? '1' : '0'}</IsActive>`);
        if (f.CompanyName)
            lines.push(`        <CompanyName>${this.escapeXml(f.CompanyName)}</CompanyName>`);
        if (f.FirstName)
            lines.push(`        <FirstName>${this.escapeXml(f.FirstName)}</FirstName>`);
        if (f.LastName)
            lines.push(`        <LastName>${this.escapeXml(f.LastName)}</LastName>`);
        if (f.Phone)
            lines.push(`        <Phone>${this.escapeXml(f.Phone)}</Phone>`);
        if (f.Email)
            lines.push(`        <Email>${this.escapeXml(f.Email)}</Email>`);
        if (f.AccountNumber)
            lines.push(`        <AccountNumber>${f.AccountNumber}</AccountNumber>`);
        if (f.CreditLimit !== undefined)
            lines.push(`        <CreditLimit>${f.CreditLimit}</CreditLimit>`);
        if (f.BillAddress)
            lines.push(this.buildAddress(f.BillAddress, 'BillAddress'));
        if (f.TermsRef)
            lines.push(this.buildEntityRef(f.TermsRef, 'TermsRef'));
        return lines.join('\n');
    }
    buildItemFields(f) {
        const lines = [];
        if (f.Name)
            lines.push(`        <Name>${this.escapeXml(f.Name)}</Name>`);
        if (f.IsActive !== undefined)
            lines.push(`        <IsActive>${f.IsActive ? '1' : '0'}</IsActive>`);
        if (f.Type) {
            const typeMap = {
                Inventory: 'ItemInventoryAdd', Service: 'ItemServiceAdd',
                NonInventory: 'ItemNonInventoryAdd', FixedAsset: 'ItemFixedAssetAdd',
                OtherCharge: 'ItemOtherChargeAdd', Discount: 'ItemDiscountAdd',
                SalesTax: 'ItemSalesTaxAdd', Group: 'ItemGroupAdd',
            };
            const typeTag = typeMap[f.Type] ?? 'ItemServiceAdd';
            lines.push(`        <${typeTag}>`);
        }
        if (f.SalesPrice !== undefined)
            lines.push(`        <SalesPrice>${f.SalesPrice}</SalesPrice>`);
        if (f.PurchaseCost !== undefined)
            lines.push(`        <PurchaseCost>${f.PurchaseCost}</PurchaseCost>`);
        if (f.QuantityOnHand !== undefined)
            lines.push(`        <QuantityOnHand>${f.QuantityOnHand}</QuantityOnHand>`);
        if (f.IncomeAccountRef)
            lines.push(this.buildEntityRef(f.IncomeAccountRef, 'IncomeAccountRef'));
        if (f.COGSAccountRef)
            lines.push(this.buildEntityRef(f.COGSAccountRef, 'COGSAccountRef'));
        if (f.AssetAccountRef)
            lines.push(this.buildEntityRef(f.AssetAccountRef, 'AssetAccountRef'));
        if (f.PrefVendorRef)
            lines.push(this.buildEntityRef(f.PrefVendorRef, 'PrefVendorRef'));
        if (f.SalesTaxCodeRef)
            lines.push(this.buildEntityRef(f.SalesTaxCodeRef, 'SalesTaxCodeRef'));
        if (f.ParentRef)
            lines.push(this.buildEntityRef(f.ParentRef, 'ParentRef'));
        return lines.join('\n');
    }
    buildInvoiceFields(f) {
        const lines = [];
        if (f.CustomerRef)
            lines.push(this.buildEntityRef(f.CustomerRef, 'CustomerRef'));
        if (f.TxnDate)
            lines.push(`        <TxnDate>${f.TxnDate}</TxnDate>`);
        if (f.RefNumber)
            lines.push(`        <RefNumber>${this.escapeXml(f.RefNumber)}</RefNumber>`);
        if (f.CustomerMemo)
            lines.push(`        <CustomerMemo>${this.escapeXml(f.CustomerMemo)}</CustomerMemo>`);
        if (f.DueDate)
            lines.push(`        <DueDate>${f.DueDate}</DueDate>`);
        if (f.BillAddress)
            lines.push(this.buildAddress(f.BillAddress, 'BillAddress'));
        if (f.ShipAddress)
            lines.push(this.buildAddress(f.ShipAddress, 'ShipAddress'));
        if (f.TermsRef)
            lines.push(this.buildEntityRef(f.TermsRef, 'TermsRef'));
        if (f.SalesRepRef)
            lines.push(this.buildEntityRef(f.SalesRepRef, 'SalesRepRef'));
        if (f.PaymentMethodRef)
            lines.push(this.buildEntityRef(f.PaymentMethodRef, 'PaymentMethodRef'));
        if (f.DepositToAccountRef)
            lines.push(this.buildEntityRef(f.DepositToAccountRef, 'DepositToAccountRef'));
        // Line items
        const lineItems = f.LineItems;
        if (lineItems) {
            for (const line of lineItems) {
                lines.push('        <InvoiceLineAdd>');
                if (line.ItemRef)
                    lines.push(this.buildEntityRef(line.ItemRef, 'ItemRef', 8));
                if (line.Desc)
                    lines.push(`          <Desc>${this.escapeXml(line.Desc)}</Desc>`);
                if (line.Quantity !== undefined)
                    lines.push(`          <Quantity>${line.Quantity}</Quantity>`);
                if (line.Rate !== undefined)
                    lines.push(`          <Rate>${line.Rate}</Rate>`);
                if (line.Amount !== undefined)
                    lines.push(`          <Amount>${line.Amount}</Amount>`);
                if (line.ServiceDate)
                    lines.push(`          <ServiceDate>${line.ServiceDate}</ServiceDate>`);
                if (line.TaxCodeRef)
                    lines.push(this.buildEntityRef(line.TaxCodeRef, 'TaxCodeRef', 8));
                lines.push('        </InvoiceLineAdd>');
            }
        }
        return lines.join('\n');
    }
    buildPaymentFields(f) {
        const lines = [];
        if (f.CustomerRef)
            lines.push(this.buildEntityRef(f.CustomerRef, 'CustomerRef'));
        if (f.TxnDate)
            lines.push(`        <TxnDate>${f.TxnDate}</TxnDate>`);
        if (f.RefNumber)
            lines.push(`        <RefNumber>${this.escapeXml(f.RefNumber)}</RefNumber>`);
        if (f.TotalAmount !== undefined)
            lines.push(`        <TotalAmount>${f.TotalAmount}</TotalAmount>`);
        if (f.PaymentMethodRef)
            lines.push(this.buildEntityRef(f.PaymentMethodRef, 'PaymentMethodRef'));
        if (f.DepositToAccountRef)
            lines.push(this.buildEntityRef(f.DepositToAccountRef, 'DepositToAccountRef'));
        const appliedTxns = f.AppliedToTxn;
        if (appliedTxns) {
            for (const at of appliedTxns) {
                lines.push('        <AppliedToTxnAdd>');
                lines.push(`          <TxnID>${at.TxnID}</TxnID>`);
                lines.push(`          <PaymentAmount>${at.PaymentAmount}</PaymentAmount>`);
                lines.push('        </AppliedToTxnAdd>');
            }
        }
        return lines.join('\n');
    }
    buildGenericFields(fields) {
        return Object.entries(fields)
            .filter(([, v]) => v !== undefined && v !== null)
            .map(([k, v]) => `        <${k}>${typeof v === 'string' ? this.escapeXml(v) : v}</${k}>`)
            .join('\n');
    }
    buildAddress(addr, tagName) {
        const lines = [`        <${tagName}>`];
        if (addr.Addr1)
            lines.push(`          <Addr1>${this.escapeXml(addr.Addr1)}</Addr1>`);
        if (addr.Addr2)
            lines.push(`          <Addr2>${this.escapeXml(addr.Addr2)}</Addr2>`);
        if (addr.Addr3)
            lines.push(`          <Addr3>${this.escapeXml(addr.Addr3)}</Addr3>`);
        if (addr.City)
            lines.push(`          <City>${this.escapeXml(addr.City)}</City>`);
        if (addr.State)
            lines.push(`          <State>${addr.State}</State>`);
        if (addr.PostalCode)
            lines.push(`          <PostalCode>${addr.PostalCode}</PostalCode>`);
        if (addr.Country)
            lines.push(`          <Country>${addr.Country}</Country>`);
        lines.push(`        </${tagName}>`);
        return lines.join('\n');
    }
    buildEntityRef(ref, tagName, indent = 6) {
        const pad = ' '.repeat(indent);
        if (ref.ListID)
            return `${pad}<${tagName}>\n${pad}  <ListID>${ref.ListID}</ListID>\n${pad}</${tagName}>`;
        if (ref.FullName)
            return `${pad}<${tagName}>\n${pad}  <FullName>${this.escapeXml(ref.FullName)}</FullName>\n${pad}</${tagName}>`;
        return `${pad}<${tagName}/>`;
    }
    escapeXml(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }
}
exports.QBXMLBuilder = QBXMLBuilder;
//# sourceMappingURL=builder.js.map