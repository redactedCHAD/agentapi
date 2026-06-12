"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = handler;
const zod_1 = require("zod");
// ── Schema validation ──
const customerSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(41),
    email: zod_1.z.string().email().optional(),
    company_name: zod_1.z.string().max(30).optional(),
    phone: zod_1.z.string().max(21).optional(),
    is_active: zod_1.z.boolean().default(true),
    billing_address: zod_1.z.object({
        line1: zod_1.z.string().max(41).optional(),
        city: zod_1.z.string().max(31).optional(),
        state: zod_1.z.string().max(2).optional(),
        postal_code: zod_1.z.string().max(13).optional(),
    }).optional(),
});
const querySchema = zod_1.z.object({
    limit: zod_1.z.coerce.number().max(500).default(100),
    active: zod_1.z.enum(['true', 'false', 'all']).default('all'),
    name: zod_1.z.string().optional(),
    list_id: zod_1.z.string().optional(),
    from_modified: zod_1.z.string().optional(),
    cursor: zod_1.z.string().optional(),
});
// ── Auth ──
function authenticate(req) {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) {
        return { ok: false, error: 'Missing Authorization header. Use: Bearer <api_key>' };
    }
    const key = auth.slice(7);
    // In production, validate against database
    // For now, accept the test key
    if (key.startsWith('ak_test_') || key.startsWith('ak_live_')) {
        // Extract customer ID from key (simplified)
        const customerId = key.replace(/^ak_(test|live)_/, 'cust_');
        return { customerId, tier: key.startsWith('ak_live_') ? 'builder' : 'starter', ok: true };
    }
    return { ok: false, error: 'Invalid API key' };
}
// ── GET /api/v1/customers ──
async function handler(req, res) {
    // CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }
    const auth = authenticate(req);
    if (!auth.ok) {
        res.status(401).json({ error: auth.error });
        return;
    }
    switch (req.method) {
        case 'GET':
            return listCustomers(req, res, auth.customerId);
        case 'POST':
            return createCustomer(req, res, auth.customerId);
        default:
            res.status(405).json({ error: 'Method not allowed' });
    }
}
async function listCustomers(req, res, customerId) {
    const parse = querySchema.safeParse(req.query);
    if (!parse.success) {
        res.status(400).json({ error: 'Invalid query params', details: parse.error.flatten() });
        return;
    }
    const { limit, active, name, list_id, from_modified } = parse.data;
    // In production: look up the customer's connector, send job, wait for result
    // For now, return mock data showing the structure
    const mockData = [
        {
            id: 'qbd_80000001-1234567890',
            name: 'Acme Corp',
            email: 'billing@acme.com',
            is_active: true,
            created_at: '2026-01-15T10:30:00Z',
            updated_at: '2026-03-20T14:22:00Z',
            balance: 12500.00,
        },
        {
            id: 'qbd_80000002-9876543210',
            name: 'Beta LLC',
            email: 'hello@beta.com',
            is_active: true,
            created_at: '2026-02-28T09:15:00Z',
            updated_at: '2026-06-01T11:45:00Z',
            balance: 8750.00,
        },
    ];
    res.json({
        data: mockData,
        total: mockData.length,
        limit,
        next_cursor: null,
    });
}
async function createCustomer(req, res, customerId) {
    const parse = customerSchema.safeParse(req.body);
    if (!parse.success) {
        res.status(422).json({ error: 'Validation failed', details: parse.error.flatten() });
        return;
    }
    const { name, email, company_name, phone, is_active, billing_address } = parse.data;
    // In production: send job to connector via WebSocket, wait for result
    // For now, return mock response
    const listId = `80000001-${Date.now()}`;
    res.status(201).json({
        id: `qbd_${listId}`,
        qb_list_id: listId,
        name,
        email,
        company_name,
        phone,
        is_active,
        billing_address,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
    });
}
