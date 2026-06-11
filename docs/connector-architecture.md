# QuickBooks Desktop Connector Architecture

## 1. Executive Summary

QuickBooks Desktop (QBD) is a local-first, Windows-only application with no native REST API or cloud event system. Integrating a cloud SaaS with QBD requires bridging the gap between the customer's Windows machine (where QBD runs) and your cloud service. This document defines the connector architecture for doing so.

**Key insight:** There are only two integration paths — the Desktop SDK (local-only) and the Web Connector (QBWC). For any cloud SaaS, **QBWC is the only viable path**. The architecture described here wraps QBWC with a modern REST/JSON abstraction layer, similar to what Conductor (conductor.is, $25K MRR) has built.

---

## 2. The Three-Layer QBD Integration Stack

```
┌─────────────────────────────────────────────────────────┐
│                   Your Cloud Service                     │
│              (REST API, JSON, OAuth 2.0)                │
└──────────────────────┬──────────────────────────────────┘
                       │  HTTPS (port 443)
                       │
┌──────────────────────▼──────────────────────────────────┐
│              QuickBooks Web Connector (QBWC)             │
│   Windows service on customer machine                    │
│   Polls your SOAP endpoint every N minutes                │
│   Relays qbXML requests/responses                        │
└──────────────────────┬──────────────────────────────────┘
                       │  COM / qbXML
                       │
┌──────────────────────▼──────────────────────────────────┐
│              QuickBooks Desktop (QBD)                    │
│   Proprietary company file (.qbw)                        │
│   Exposes data via qbXML request/response model          │
└─────────────────────────────────────────────────────────┘
```

| Layer | Role | Technology |
|-------|------|------------|
| **QuickBooks Desktop SDK** | Developer toolkit and API reference surface | COM (QBFC), qbXML |
| **QuickBooks Web Connector** | Windows bridge that polls a web service and passes requests into QBD | SOAP, qbXML, scheduled polling |
| **qbXML** | The XML request/response language used throughout the stack | XML |

These are **not competing products** — they are three parts of the same legacy integration model.

---

## 3. QB Desktop SDK (QBFC/qbXML)

### 3.1 COM Objects (QBFC)

The SDK exposes COM objects via the `qbFC13` type library. Key objects:

| Object | Purpose |
|--------|---------|
| `QBSessionManager` | Entry point — opens connection, creates message sets, sends requests |
| `IMsgSetRequest` | Container for one or more qbXML requests |
| `IMsgSetResponse` | Container for responses from QBD |
| `IResponseList` | List of `IResponse` objects (one per request) |
| `IResponse` | Single response with `StatusCode`, `Detail` (typed result), `Type` |

**Session lifecycle:**
```csharp
var sessMgr = new QBSessionManager();
sessMgr.OpenConnection("", "My App");          // App name shown in QBD
sessMgr.BeginSession("", ENOpenMode.omDontCare); // Use current QBD mode
// ... send requests ...
sessMgr.EndSession();
sessMgr.CloseConnection();
```

**Key constraints:**
- QBD must be running on the same machine
- App must run at the same user level (not elevated/admin)
- First connection triggers a QBD authorization popup
- Sessions are stateful — mishandling `EndSession` can lock up QBD

### 3.2 Supported Operations

The SDK supports 130+ object types. Major categories:

| Category | Operations | Examples |
|----------|-----------|---------|
| **Customers** | Add, Modify, Query, Delete | CustomerAdd, CustomerMod, CustomerQuery |
| **Vendors** | Add, Modify, Query, Delete | VendorAdd, VendorQuery |
| **Items** | Add, Modify, Query, Delete | ItemInventoryAdd, ItemServiceQuery, ItemQuery |
| **Invoices** | Add, Modify, Query | InvoiceAdd, InvoiceMod, InvoiceQuery |
| **Sales Orders** | Add, Modify, Query | SalesOrderAdd, SalesOrderQuery |
| **Payments** | Add, Receive, Query | ReceivePaymentAdd, BillPaymentCheckAdd |
| **Journal Entries** | Add, Query | JournalEntryAdd, JournalEntryQuery |
| **Reports** | Query | ProfitAndLoss, BalanceSheet, ARAging |
| **Custom Fields** | Add, Query | DataExtAdd, DataExtDefQuery |

### 3.3 qbXML Format

qbXML is the XML serialization format. Every request/response follows this envelope:

```xml
<?xml version="1.0"?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRq onError="stopOnError">
    <!-- One or more request elements -->
  </QBXMLMsgsRq>
</QBXML>
```

**`onError` values:**
- `stopOnError` — halt on first error (recommended for writes)
- `continueOnError` — process all requests, report errors in responses

---

## 4. qbXML Samples

### 4.1 CustomerAdd

```xml
<?xml version="1.0"?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRq onError="stopOnError">
    <CustomerAddRq requestID="1">
      <CustomerAdd>
        <Name>Joe Customer</Name>
        <IsActive>1</IsActive>
        <CompanyName>Joes Garage</CompanyName>
        <Salutation>Mr</Salutation>
        <FirstName>Joe</FirstName>
        <LastName>Customer</LastName>
        <BillAddress>
          <Addr1>123 Main St.</Addr1>
          <City>Mountain View</City>
          <State>CA</State>
          <PostalCode>94566</PostalCode>
        </BillAddress>
        <Phone>650-944-1111</Phone>
        <Email>joe@joegarage.com</Email>
        <TermsRef>
          <FullName>Net 30</FullName>
        </TermsRef>
        <AccountNumber>89087</AccountNumber>
        <CreditLimit>2000.00</CreditLimit>
      </CustomerAdd>
    </CustomerAddRq>
  </QBXMLMsgsRq>
</QBXML>
```

**Key fields:**
- `Name` — required, must be unique
- `IsActive` — 1/0
- `TermsRef`, `ItemSalesTaxRef` — reference existing objects by `FullName` or `ListID`
- `ParentRef` — for creating job sub-customers

### 4.2 InvoiceAdd

```xml
<?xml version="1.0"?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRq onError="stopOnError">
    <InvoiceAddRq requestID="1">
      <InvoiceAdd>
        <CustomerRef>
          <FullName>Joe Customer</FullName>
        </CustomerRef>
        <TxnDate>2026-06-15</TxnDate>
        <RefNumber>INV-001</RefNumber>
        <BillAddress>
          <Addr1>123 Main St.</Addr1>
          <City>Mountain View</City>
          <State>CA</State>
          <PostalCode>94566</PostalCode>
        </BillAddress>
        <InvoiceLineAdd>
          <ItemRef>
            <FullName>Consulting Services</FullName>
          </ItemRef>
          <Desc>Strategy consulting - June 2026</Desc>
          <Quantity>10</Quantity>
          <Rate>150.00</Rate>
        </InvoiceLineAdd>
        <InvoiceLineAdd>
          <ItemRef>
            <FullName>Travel Expenses</FullName>
          </ItemRef>
          <Desc>Travel to client site</Desc>
          <Amount>250.00</Amount>
        </InvoiceLineAdd>
      </InvoiceAdd>
    </InvoiceAddRq>
  </QBXMLMsgsRq>
</QBXML>
```

**Key fields:**
- `CustomerRef` — required, must reference existing customer
- `RefNumber` — invoice number (auto-generated if omitted and QBD setting allows)
- `InvoiceLineAdd` — each line needs `ItemRef` + (`Quantity`+`Rate` OR `Amount`)
- `ARAccountRef` — optional override for A/R account

### 4.3 ItemQuery

```xml
<?xml version="1.0"?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRq onError="stopOnError">
    <ItemQueryRq requestID="1">
      <MaxReturned>100</MaxReturned>
      <ActiveStatus>ActiveOnly</ActiveStatus>
      <OwnerID>0</OwnerID>
    </ItemQueryRq>
  </QBXMLMsgsRq>
</QBXML>
```

**Key filter fields:**
- `MaxReturned` — limit results (recommended for large datasets)
- `ActiveStatus` — `ActiveOnly`, `InactiveOnly`, `All`
- `FromModifiedDate` / `ToModifiedDate` — incremental sync window
- `OwnerID` — filter by data owner (for multi-app setups)
- `FullName` / `ListID` — query specific items

**Response includes:** `ListID`, `Name`, `FullName`, `IsActive`, `Type`, `QuantityOnHand`, `SalesPrice`, `SalesTaxCodeRef`, etc.

---

## 5. QBWC Protocol (SOAP)

### 5.1 Session Lifecycle

QBWC uses a **polling model** — the customer's machine initiates all communication. Each poll cycle follows this sequence:

```
QBWC                          Your SOAP Server
  │                                │
  ├── authenticate(user, pass) ───►│  Returns: [ticket, companyFilePath|"nvu"]
  │                                │
  ├── sendRequestXML(ticket) ─────►│  Returns: qbXML request string | "" (done)
  │                                │
  ├── receiveResponseXML ─────────►│  Returns: response status code (0=success)
  │    (ticket, responseXML)       │
  │                                │
  ├── sendRequestXML(ticket) ─────►│  Returns: next qbXML request | ""
  │                                │
  ├── ... (loop until "")          │
  │                                │
  └── closeConnection(ticket) ────►│  Returns: "OK"
```

### 5.2 SOAP Methods

| Method | Input | Output | Purpose |
|--------|-------|--------|---------|
| `serverVersion` | — | version string | Informational |
| `clientVersion` | QBWC version | `"W:..."` / `"E:..."` / `null` | Version check |
| `authenticate` | username, password | `[ticket, companyFile]` | Auth + session creation |
| `sendRequestXML` | ticket | qbXML string or `""` | Get next request |
| `receiveResponseXML` | ticket, responseXML | status code (int) | Deliver response |
| `connectionError` | ticket, hresult, message | error string | Error reporting |
| `getLastError` | ticket | error string | Last error |
| `closeConnection` | ticket | `"OK"` | End session |

### 5.3 Authentication Flow

```
authenticate("myuser", "mypass") →
  Returns: ["{guid-ticket}", "C:\\path\\company.qbw"]
           or ["{guid-ticket}", "nvu"]  (not valid user)
```

- `ticket` = session identifier (GUID), valid for the entire sync cycle
- Second element = company file path if auth succeeds, `"nvu"` if not
- Your server must validate credentials and track session state

### 5.4 QWC Configuration File

The `.qwc` file registers your service with QBWC:

```xml
<?xml version="1.0"?>
<QBWCXML>
  <AppName>AgentAPI Connector</AppName>
  <AppID></AppID>
  <AppURL>https://api.agentapi.com/qbwc</AppURL>
  <AppDescription>AgentAPI QuickBooks Desktop Connector</AppDescription>
  <AppSupport>https://agentapi.com/support</AppSupport>
  <OwnerID>{57F3B9B1-86F1-4fcc-B1EE-566DE1813D20}</OwnerID>
  <FileID>{90A44FB5-33D9-4815-AC85-BC87A7E7D1EB}</FileID>
  <UserName>end-user-123</UserName>
  <QBType>QBFS</QBType>
  <IsReadOnly>false</IsReadOnly>
  <Notify>false</Notify>
  <PersonalDataPref>pdpNotNeeded</PersonalDataPref>
  <UnattendedModePref>umpOptional</UnattendedModePref>
  <Scheduler>
    <RunEveryNMinutes>5</RunEveryNMinutes>
  </Scheduler>
</QBWCXML>
```

**Key fields:**
- `AppURL` — your SOAP endpoint URL (must be HTTPS in production)
- `OwnerID` / `FileID` — GUIDs for private data storage in the QBD company file
- `QBType` — `QBFS` (QuickBooks Financial Software) or `QBPOS`
- `Scheduler` — polling interval (minutes) or cron expression

### 5.5 Error Codes

| Code | Meaning |
|------|---------|
| `0` | Success |
| `-1` | General error |
| `3120` | Object not found |
| `3180` | Access denied |
| `3250` | Invalid request (missing required field) |
| `3260` | Name already exists |
| `3270` | Validation error |

---

## 6. Tunnel Approach: WebSocket over TLS (Port 443)

### 6.1 Problem

QBWC requires a **public HTTPS endpoint** that the customer's machine can reach. This means:
- Your cloud service needs a public URL
- The customer's machine initiates outbound connections (no inbound firewall rules needed)
- Standard HTTPS (port 443) works through virtually all corporate firewalls

### 6.2 Recommended Architecture: WebSocket Tunnel

```
┌─────────────────────┐         ┌──────────────────────────┐
│  Customer Machine   │         │  Cloud Service            │
│                     │         │                           │
│  QBD ◄──► QBWC ◄──►│◄─WSS──►│  WebSocket Gateway        │
│                     │  :443   │       │                   │
│  (Windows agent     │         │  ┌────▼────────────────┐  │
│   auto-updates)     │         │  │  REST-to-qbXML      │  │
│                     │         │  │  Translation Layer   │  │
└─────────────────────┘         │  └────┬────────────────┘  │
                                │       │                   │
                                │  ┌────▼────────────────┐  │
                                │  │  Job Queue           │  │
                                │  │  (Redis/BullMQ)      │  │
                                │  └─────────────────────┘  │
                                └──────────────────────────┘
```

**Why WebSocket over raw TLS or gRPC:**

| Approach | Pros | Cons | Verdict |
|----------|------|------|---------|
| **WebSocket (WSS)** | Works on port 443, firewall-friendly, bidirectional, simple protocol, widely supported | Slight overhead vs raw TCP | **Recommended** |
| **Raw TLS tunnel** | Minimal overhead | Requires custom protocol, harder to debug, may be blocked by deep packet inspection | Overkill |
| **gRPC** | Strong typing, streaming | Requires HTTP/2, some firewalls block it, more complex | Risky for enterprise firewalls |
| **ngrok-style** | Proven pattern, outbound-only | Adds third-party dependency, cost at scale | Good for MVP |

**WebSocket protocol design:**

```json
// Client → Server: Authenticate
{
  "type": "auth",
  "apiKey": "ak_live_...",
  "machineId": "machine-uuid"
}

// Server → Client: New job available
{
  "type": "job",
  "jobId": "job-uuid",
  "operation": "CustomerAdd",
  "payload": { /* JSON representation of the operation */ }
}

// Client → Server: Job result
{
  "type": "result",
  "jobId": "job-uuid",
  "status": "success",
  "qbxml": "<QBXML>...</QBXML>"  // or error details
}

// Server → Client: Ping (keepalive)
{
  "type": "ping"
}

// Client → Server: Pong
{
  "type": "pong"
}
```

### 6.3 Fallback: QBWC SOAP Endpoint

For customers who prefer the traditional QBWC approach (or whose IT policies require it), also expose a standard SOAP endpoint:

```
POST /qbwc
Content-Type: text/xml; charset=utf-8
SOAPAction: "http://developer.intuit.com/authenticate"

<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
               xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <soap:Body>
    <authenticate xmlns="http://developer.intuit.com/">
      <strUserName>username</strUserName>
      <strPassword>password</strPassword>
    </authenticate>
  </soap:Body>
</soap:Envelope>
```

---

## 7. Existing Open-Source Projects

### 7.1 Reference Implementations

| Project | Language | Stars | Description |
|---------|----------|-------|-------------|
| [jsgoupil/quickbooks-sync](https://github.com/jsgoupil/quickbooks-sync) | C# | 97 | NuGet packages for qbXML + Web Connector. Most complete open-source QBWC implementation. Supports .NET Standard 2.0. |
| [CoolDotty/n8n-QuickBooks-Web-Connect](https://github.com/CoolDotty/n8n-QuickBooks-Web-Connect) | TypeScript | — | n8n community node implementing QBWC SOAP protocol. Good reference for Node.js SOAP handling. |
| [austegui/SOAPserver](https://github.com/austegui/SOAPserver) | TypeScript | — | Node.js + Express SOAP server bridging Supabase to QBD via QBWC. |
| [IntuitDeveloper/QBXML_SDK13_Samples](https://github.com/IntuitDeveloper/QBXML_SDK13_Samples) | C# | — | Official Intuit SDK samples with qbXML request/response files. |
| [Drupal QBWC module](https://www.drupal.org/project/qbwc) | PHP | — | Drupal module implementing QBWC SOAP server, QWC generation, and hooks. |

### 7.2 Key Patterns from Open Source

From `jsgoupil/quickbooks-sync` (most mature):

```csharp
// Service registration
services.AddWebConnector(options => {
    options.AddAuthenticator<Authenticator>()
           .WithStep<CustomerQuery.Request, CustomerQuery.Response>()
           .WithStep<InvoiceQuery.Request, InvoiceQuery.Response>();
});

// Step implementation
public class CustomerQuery
{
    public class Request : StepQueryRequestBase<CustomerQueryRqType>
    {
        public override string Name => "CustomerQuery";
        protected override Task<bool> ExecuteRequestAsync(
            IAuthenticatedTicket ticket, CustomerQueryRqType request)
        {
            // Build qbXML request, return true if more steps follow
        }
    }
}
```

**Pattern:** Chain of Responsibility — each step produces the next qbXML request. The framework handles SOAP, session state, and QBWC polling.

---

## 8. Windows Packaging Strategy

### 8.1 Recommended: Electron + Squirrel.Windows

| Approach | Pros | Cons | Verdict |
|----------|------|------|---------|
| **Electron + Squirrel** | Auto-updates, cross-platform codebase, modern JS/TS | Larger bundle size (~150MB) | **Recommended** |
| **.NET WPF + ClickOnce** | Native Windows, smaller bundle, familiar to QBD devs | ClickOnce is deprecated, limited auto-update | Viable alternative |
| **.NET MAUI** | Modern .NET, single codebase | Still maturing, smaller community | Future option |
| **MSI (WiX)** | Enterprise-friendly, no auto-update needed | Manual updates, no delta patches | For enterprise customers |

### 8.2 Electron + Squirrel.Windows Setup

```json
// package.json
{
  "name": "agentapi-qbd-connector",
  "version": "1.0.0",
  "main": "main.js",
  "scripts": {
    "start": "electron .",
    "dist": "electron-builder --win"
  },
  "build": {
    "appId": "com.agentapi.qbd-connector",
    "productName": "AgentAPI QuickBooks Connector",
    "win": {
      "target": ["nsis", "squirrel"],
      "icon": "assets/icon.ico"
    },
    "squirrelWindows": {
      "iconUrl": "https://agentapi.com/icon.ico",
      "loadingGif": "assets/loading.gif"
    }
  }
}
```

**Auto-update flow:**
1. App checks `https://agentapi.com/updates/latest` on startup
2. If new version exists, downloads delta package via Squirrel
3. Applies update in background
4. Prompts user to restart (or auto-restarts during idle)

**Distribution:**
- Host updates on S3/CloudFront (or GitHub Releases)
- Squirrel handles delta packages, rollback, and clean installs
- No admin rights required for install/update

### 8.3 System Tray App

The connector should run as a system tray application (not a visible window):

```javascript
// main.js
const { app, Tray, Menu, BrowserWindow } = require('electron');
const path = require('path');

let tray = null;
let connection = null;

app.whenReady().then(() => {
  tray = new Tray(path.join(__dirname, 'assets/tray-icon.png'));
  
  const contextMenu = Menu.buildFromTemplate([
    { label: 'AgentAPI QuickBooks Connector', enabled: false },
    { label: 'Status: Connected', enabled: false },
    { type: 'separator' },
    { label: 'Open Dashboard', click: () => showDashboard() },
    { label: 'Sync Now', click: () => triggerSync() },
    { label: 'View Logs', click: () => showLogs() },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ]);
  
  tray.setToolTip('AgentAPI QuickBooks Connector');
  tray.setContextMenu(contextMenu);
  
  // Start WebSocket connection
  startConnection();
});
```

---

## 9. Security Architecture

### 9.1 mTLS vs API Key Handshake

| Factor | mTLS | API Key + HMAC | Verdict |
|--------|------|----------------|---------|
| **Identity assurance** | Strong (certificate-bound) | Moderate (key-based) | mTLS wins |
| **Key rotation** | Complex (cert lifecycle) | Simple (regenerate key) | API key wins |
| **Implementation complexity** | High (PKI infrastructure) | Low | API key wins |
| **Phishing resistance** | High (cert can't be phished) | Moderate (key can be leaked) | mTLS wins |
| **Enterprise readiness** | High | Moderate | mTLS wins |
| **Operational overhead** | High | Low | API key wins |

### 9.2 Recommended: Tiered Approach

**Phase 1 (MVP): API Key + TLS**
```
Client ──TLS──► Server
  │                │
  ├── Header: X-API-Key: ak_live_... ──►│
  │                                      │ Validates key, returns JWT
  ◄── { token: "jwt..." } ──────────────┤
```

- API key delivered during onboarding (one-time setup)
- All connections over TLS 1.3 (port 443)
- HMAC-SHA256 request signing for write operations
- JWT tokens for session management (short-lived: 15 min)

**Phase 2 (Enterprise): mTLS**
```
Client ──mTLS──► Server
  │                │
  ├── Client cert (issued by AgentAPI CA) ──►│
  │                                          │ Validates cert chain
  ◄── Session established ──────────────────┤
```

- Issue customer-specific certificates during onboarding
- Certificates valid for 90 days, auto-renewed via agent
- Fallback to API key for customers who can't do mTLS

### 9.3 Data Protection

| Layer | Mechanism |
|-------|-----------|
| **Transport** | TLS 1.3 (all connections) |
| **At rest** | AES-256-GCM for cached QBD data on disk |
| **Secrets** | Windows DPAPI for local credential storage |
| **API keys** | SHA-256 hashed in database (never stored plaintext) |
| **Audit** | All operations logged with timestamp, machine ID, user ID |

### 9.4 QBWC-Specific Security

- QBWC sends username/password in SOAP `authenticate` call — **must use HTTPS**
- Store QBWC passwords hashed (bcrypt) — never plaintext
- Validate `OwnerID` and `FileID` from QWC file to prevent cross-tenant access
- Rate-limit SOAP endpoints to prevent brute force

---

## 10. Wire Format Specification

### 10.1 REST-to-qbXML Translation Layer

The core abstraction: translate between modern REST/JSON and legacy qbXML.

```
REST Request:
POST /api/v1/customers
{
  "name": "Acme Corp",
  "email": "billing@acme.com",
  "billing_address": {
    "line1": "123 Main St",
    "city": "San Francisco",
    "state": "CA",
    "postal_code": "94105"
    }
}

        ↓ translates to ↓

qbXML Request:
<CustomerAddRq requestID="uuid-1">
  <CustomerAdd>
    <Name>Acme Corp</Name>
    <Email>billing@acme.com</Email>
    <BillAddress>
      <Addr1>123 Main St</Addr1>
      <City>San Francisco</City>
      <State>CA</State>
      <PostalCode>94105</PostalCode>
    </BillAddress>
  </CustomerAdd>
</CustomerAddRq>

        ↓ QBD processes, returns ↓

qbXML Response:
<CustomerAddRs requestID="uuid-1" statusCode="0">
  <CustomerRet>
    <ListID>80000001-1234567890</ListID>
    <Name>Acme Corp</Name>
    <Email>billing@acme.com</Email>
    ...
  </CustomerRet>
</CustomerAddRs>

        ↓ translates to ↓

REST Response:
{
  "id": "qbd_80000001-1234567890",
  "name": "Acme Corp",
  "email": "billing@acme.com",
  "qb_list_id": "80000001-1234567890",
  "created_at": "2026-06-15T10:30:00Z"
}
```

### 10.2 Object Mapping Convention

| REST Field | qbXML Field | Notes |
|------------|-------------|-------|
| `id` | `ListID` | QBD's immutable identifier |
| `name` | `Name` | Unique, max 41 chars |
| `email` | `Email` | Single email address |
| `billing_address.line1` | `BillAddress/Addr1` | Max 41 chars per line |
| `billing_address.city` | `BillAddress/City` | Max 31 chars |
| `is_active` | `IsActive` | boolean → "1"/"0" |
| `created_at` | `TimeCreated` | ISO 8601 → QBD datetime |
| `updated_at` | `TimeModified` | ISO 8601 → QBD datetime |

### 10.3 Error Translation

| qbXML Error | REST Error |
|-------------|-----------|
| `statusCode="3260"` (name exists) | `409 CONFLICT` — "Customer with this name already exists" |
| `statusCode="3120"` (not found) | `404 NOT_FOUND` — "Customer not found" |
| `statusCode="3250"` (invalid) | `422 UNPROCESSABLE_ENTITY` — "Missing required field: Name" |
| `statusCode="3180"` (access denied) | `403 FORBIDDEN` — "QuickBooks denied access. Check company file permissions." |
| `statusCode="-1"` (general) | `502 BAD_GATEWAY` — "QuickBooks returned an error: {message}" |

---

## 11. Protocol Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        SYNC CYCLE                                   │
│                                                                     │
│  SaaS API          Agent (Windows)           QBD + QBWC             │
│     │                    │                        │                 │
│     │  1. POST /jobs     │                        │                 │
│     │  {operation, data} │                        │                 │
│     │───────────────────►│                        │                 │
│     │                    │                        │                 │
│     │  2. 201 Created    │                        │                 │
│     │  {job_id, status}  │                        │                 │
│     │◄───────────────────│                        │                 │
│     │                    │                        │                 │
│     │                    │  3. QBWC poll (SOAP)   │                 │
│     │                    │  authenticate()        │                 │
│     │                    │───────────────────────►│                 │
│     │                    │                        │                 │
│     │                    │  4. sendRequestXML()   │                 │
│     │                    │◄───────────────────────│                 │
│     │                    │                        │                 │
│     │  5. GET /jobs/next │                        │                 │
│     │◄───────────────────│                        │                 │
│     │  {qbxml_request}   │                        │                 │
│     │                    │                        │                 │
│     │                    │  6. QBWC sends qbXML   │                 │
│     │                    │───────────────────────►│                 │
│     │                    │                        │                 │
│     │                    │  7. QBD processes,     │                 │
│     │                    │     returns response   │                 │
│     │                    │◄───────────────────────│                 │
│     │                    │                        │                 │
│     │                    │  8. receiveResponseXML │                 │
│     │                    │  {status: 0}           │                 │
│     │                    │───────────────────────►│                 │
│     │                    │                        │                 │
│     │  9. PUT /jobs/:id  │                        │                 │
│     │  {result: "done"}  │                        │                 │
│     │◄───────────────────│                        │                 │
│     │                    │                        │                 │
│     │                    │  10. closeConnection() │                 │
│     │                    │◄───────────────────────│                 │
│     │                    │                        │                 │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 12. Tech Trade-offs Summary

| Decision | Option A | Option B | Recommendation |
|----------|----------|----------|----------------|
| **Transport** | WebSocket (WSS) | QBWC SOAP | Support both; WSS primary, SOAP fallback |
| **Auth (MVP)** | API Key + HMAC | mTLS | API Key for MVP → mTLS for enterprise |
| **Packaging** | Electron + Squirrel | .NET + ClickOnce | Electron for speed to market |
| **qbXML generation** | Template strings | XML builder library | XML builder (type safety) |
| **Job queue** | Redis/BullMQ | PostgreSQL | Redis for speed, PG for audit trail |
| **Sync model** | Polling (QBWC) | Push (WebSocket) | Hybrid: QBWC polling + WSS for real-time |
| **Abstraction level** | Raw qbXML | Full REST/JSON | Full REST/JSON (like Conductor) |

---

## 13. References

- **Conductor (conductor.is)** — $25K MRR competitor. Provides REST/JSON abstraction over QBD. Node.js and Python SDKs. [GitHub: conductor-is](https://github.com/conductor-is)
- **Intuit Developer Portal** — [developer.intuit.com/app/developer/qbdesktop](https://developer.intuit.com/app/developer/qbdesktop/docs/develop)
- **QBWC Programmer's Guide (PDF)** — [static.developer.intuit.com/resources/QBWC_proguide.pdf](https://static.developer.intuit.com/resources/QBWC_proguide.pdf)
- **QBXML SDK Samples** — [github.com/IntuitDeveloper/QBXML_SDK13_Samples](https://github.com/IntuitDeveloper/QBXML_SDK13_Samples)
- **QuickBooks Sync (C#)** — [github.com/jsgoupil/quickbooks-sync](https://github.com/jsgoupil/quickbooks-sync) — Most complete open-source QBWC implementation
- **n8n QBWC Node** — [github.com/CoolDotty/n8n-QuickBooks-Web-Connect](https://github.com/CoolDotty/n8n-QuickBooks-Web-Connect)
- **Our landing page** — [glacial-mill-fsp2.here.now](https://glacial-mill-fsp2.here.now/)

---

## 14. Open Questions

1. **Multi-company support:** Can one agent instance handle multiple QBD company files? (Probably yes, separate QBWC instances per company file)
2. **Concurrent access:** What happens if two SaaS users trigger syncs simultaneously? (QBWC serializes — need job queue)
3. **Offline handling:** How long should jobs persist if the agent is offline? (Suggestion: 72 hours, then mark stale)
4. **Version fragmentation:** Which QBD versions to support? (Suggestion: 2021+ = ~80% market share)
5. **QBD Enterprise:** Any differences? (No — same SDK/QBWC stack, just different feature flags)
