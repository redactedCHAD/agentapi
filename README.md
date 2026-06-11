# AgentAPI

**QuickBooks Desktop as a modern JSON API.**

Stop fighting SOAP, qbXML, and the Web Connector. AgentAPI gives your app a clean REST endpoint for every QuickBooks Desktop operation.

## Quick Start

```bash
npm install @agentapi/qbxml
```

```typescript
import { QuickBooksClient } from '@agentapi/qbxml';

const qb = new QuickBooksClient();

// Build qbXML for a customer add
const xml = qb.buildCustomerAdd({
  Name: 'Acme Corp',
  Email: 'billing@acme.com',
});

// Parse a qbXML response back to JSON
const results = await qb.parseResponse(qbxmlString);
console.log(results[0].data.Name); // "Acme Corp"
```

## Packages

| Package | Version | Description |
|---------|---------|-------------|
| `@agentapi/qbxml` | 0.1.0 | JSON ↔ qbXML translation library |
| `@agentapi/connector` | 0.1.0 | Windows connector service (WebSocket + QBWC bridge) |
| `@agentapi/cloud-gateway` | 0.1.0 | REST API gateway (Express + WebSocket server) |

## Architecture

```
SaaS App → REST API → Cloud Gateway → WebSocket → Connector (Windows) → QBWC → QuickBooks Desktop
```

See [docs/connector-architecture.md](./docs/connector-architecture.md) for the full protocol specification.

## QuickBooks Desktop Entity Support

| Entity | Add | Modify | Query | Delete |
|--------|-----|--------|-------|--------|
| Customer | ✅ | ⏳ | ✅ | ✅ |
| Vendor | ✅ | ⏳ | ✅ | ⏳ |
| Item (all types) | ✅ | ⏳ | ✅ | ⏳ |
| Invoice | ✅ | ⏳ | ✅ | ⏳ |
| SalesReceipt | ⏳ | ⏳ | ⏳ | ⏳ |
| ReceivePayment | ✅ | ⏳ | ✅ | ⏳ |
| Bill | ⏳ | ⏳ | ⏳ | ⏳ |
| PurchaseOrder | ⏳ | ⏳ | ⏳ | ⏳ |
| JournalEntry | ⏳ | ⏳ | ⏳ | ⏳ |
| Reports (P&L, BS, etc.) | — | — | ✅ | — |

## API Reference

### Customers

```
GET    /v1/customers          # List customers (filter by active, name, modified date)
POST   /v1/customers          # Create a customer
GET    /v1/customers/:id      # Get customer by ListID
PUT    /v1/customers/:id      # Update customer
DELETE /v1/customers/:id      # Delete customer
```

### Invoices

```
GET    /v1/invoices           # List invoices (filter by date, customer)
POST   /v1/invoices           # Create invoice with line items
GET    /v1/invoices/:id       # Get invoice by TxnID
```

### Reports

```
GET    /v1/reports/profit-loss    # P&L report (JSON)
GET    /v1/reports/balance-sheet  # Balance sheet (JSON)
```

## Running Locally

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Run tests
npm test

# Start cloud gateway
npm run dev:gateway
```

## License

MIT
