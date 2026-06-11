/** Supported QuickBooks Desktop entities */
export type QBEntity = 'Customer' | 'Vendor' | 'Item' | 'Invoice' | 'SalesReceipt' | 'ReceivePayment' | 'Bill' | 'BillPaymentCheck' | 'PurchaseOrder' | 'SalesOrder' | 'Estimate' | 'JournalEntry' | 'Account' | 'Report';
/** Supported operations per entity */
export type QBOperation = 'Add' | 'Mod' | 'Query' | 'Delete' | 'Report';
/** qbXML request options */
export interface QBRequestOptions {
    /** qbXML version (default: 13.0) */
    qbxmlVersion?: string;
    /** Error handling: stopOnError (default) | continueOnError */
    onError?: 'stopOnError' | 'continueOnError';
    /** Request ID for tracking */
    requestID?: string;
}
/** QBWC authentication credentials */
export interface QBWCCredentials {
    username: string;
    password: string;
    /** Company file path (optional — use current open company) */
    companyFilePath?: string;
}
/** Customer entity fields */
export interface CustomerFields {
    Name: string;
    IsActive?: boolean;
    CompanyName?: string;
    Salutation?: string;
    FirstName?: string;
    LastName?: string;
    Phone?: string;
    Email?: string;
    Contact?: string;
    BillAddress?: Address;
    ShipAddress?: Address;
    TermsRef?: EntityRef;
    AccountNumber?: string;
    CreditLimit?: number;
    TaxIdentity?: string;
    Notes?: string;
    /** For sub-customers / jobs */
    ParentRef?: EntityRef;
}
/** Address block used across entities */
export interface Address {
    Addr1?: string;
    Addr2?: string;
    Addr3?: string;
    City?: string;
    State?: string;
    PostalCode?: string;
    Country?: string;
}
/** Entity reference by name or ListID */
export interface EntityRef {
    ListID?: string;
    FullName?: string;
}
/** Vendor entity fields */
export interface VendorFields {
    Name: string;
    IsActive?: boolean;
    CompanyName?: string;
    FirstName?: string;
    LastName?: string;
    Phone?: string;
    Email?: string;
    BillAddress?: Address;
    AccountNumber?: string;
    TermsRef?: EntityRef;
    CreditLimit?: number;
    TaxIdentity?: string;
    VendorTypeRef?: EntityRef;
    Notes?: string;
}
/** Item entity fields */
export interface ItemFields {
    Name: string;
    IsActive?: boolean;
    /** Item type: Inventory, Service, NonInventory, FixedAsset, OtherCharge, Discount, SalesTax, Group */
    Type: 'Inventory' | 'Service' | 'NonInventory' | 'FixedAsset' | 'OtherCharge' | 'Discount' | 'SalesTax' | 'Group';
    ParentRef?: EntityRef;
    SalesPrice?: number;
    SalesTaxCodeRef?: EntityRef;
    IncomeAccountRef?: EntityRef;
    COGSAccountRef?: EntityRef;
    AssetAccountRef?: EntityRef;
    PurchaseDesc?: string;
    PurchaseCost?: number;
    QuantityOnHand?: number;
    /** For PrefVendor */
    PrefVendorRef?: EntityRef;
}
/** Invoice line item */
export interface InvoiceLine {
    ItemRef?: EntityRef;
    Desc?: string;
    Quantity?: number;
    Rate?: number;
    Amount?: number;
    TaxCodeRef?: EntityRef;
    /** Service date for the line */
    ServiceDate?: string;
}
/** Invoice entity fields */
export interface InvoiceFields {
    CustomerRef: EntityRef;
    /** Customer message on invoice */
    CustomerMemo?: string;
    TxnDate?: string;
    RefNumber?: string;
    BillAddress?: Address;
    ShipAddress?: Address;
    TermsRef?: EntityRef;
    DueDate?: string;
    SalesRepRef?: EntityRef;
    /** Payment method ref */
    PaymentMethodRef?: EntityRef;
    /** Deposit to account */
    DepositToAccountRef?: EntityRef;
    /** Invoice lines */
    LineItems: InvoiceLine[];
}
/** ReceivePayment entity fields */
export interface ReceivePaymentFields {
    CustomerRef: EntityRef;
    TxnDate?: string;
    RefNumber?: string;
    TotalAmount: number;
    PaymentMethodRef?: EntityRef;
    DepositToAccountRef?: EntityRef;
    /** Apply to specific invoices */
    AppliedToTxn?: AppliedToTxn[];
}
/** Applied-to transaction */
export interface AppliedToTxn {
    TxnID: string;
    PaymentAmount: number;
    TxnType?: 'Invoice' | 'SalesReceipt' | 'JournalEntry';
}
/** Query filter (for any entity) */
export interface QueryFilter {
    /** Max records to return */
    MaxReturned?: number;
    /** ActiveStatus filter: ActiveOnly | InactiveOnly | All */
    ActiveStatus?: 'ActiveOnly' | 'InactiveOnly' | 'All';
    /** Date range filter */
    FromModifiedDate?: string;
    ToModifiedDate?: string;
    /** Filter by name (exact match) */
    FullName?: string;
    /** Filter by ListID */
    ListID?: string;
    /** Include retired items */
    IncludeRetired?: boolean;
    /** Owner ID for multi-app filtering */
    OwnerID?: string;
}
/** Report types supported */
export type ReportType = 'ProfitAndLoss' | 'BalanceSheet' | 'CashFlow' | 'AgedReceivables' | 'AgedPayables' | 'TrialBalance' | 'GeneralLedger' | 'BudgetOverview';
/** Report query options */
export interface ReportQueryOptions {
    ReportType: ReportType;
    DateMacro?: string;
    FromReportDate?: string;
    ToReportDate?: string;
    SummarizeRowsBy?: string;
    /** Include account name columns */
    IncludeAccounts?: 'All' | 'InUse';
    /** Report class filter */
    ClassFilter?: {
        ListID?: string;
        FullName?: string;
        Include?: 'All' | 'Selected';
    };
}
/** Union type for all entity fields */
export type EntityFields = CustomerFields | VendorFields | ItemFields | InvoiceFields | ReceivePaymentFields | Record<string, unknown>;
/** qbXML request envelope structure */
export interface QBXMLRequest {
    qbxmlVersion: string;
    onError: 'stopOnError' | 'continueOnError';
    requests: QBXMLSingleRequest[];
}
/** Single request within a qbXML message set */
export interface QBXMLSingleRequest {
    requestID: string;
    entity: QBEntity;
    operation: QBOperation;
    fields?: EntityFields;
    filter?: QueryFilter | ReportQueryOptions;
    /** For Mod/Delete operations */
    ListID?: string;
    /** Edit sequence for concurrency control */
    EditSequence?: string;
}
/** qbXML response parsing result */
export interface QBXMLParseResult {
    success: boolean;
    requestID: string;
    statusCode: number;
    statusMessage: string;
    data: Record<string, unknown> | Record<string, unknown>[];
}
/** Error translation: qbXML → REST */
export interface QBError {
    statusCode: number;
    statusMessage: string;
    /** REST-equivalent HTTP status */
    httpStatus: number;
    /** REST error code */
    code: string;
    /** Human-readable message */
    message: string;
}
//# sourceMappingURL=types.d.ts.map