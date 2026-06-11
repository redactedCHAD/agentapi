// packages/cloud-gateway/api/invoices.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';

const invoiceSchema = z.object({
  customer_ref: z.string().min(1, 'Customer reference required'),
  ref_number: z.string().max(20).optional(),
  txn_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  customer_memo: z.string().max(4095).optional(),
  billing_address: z.object({ line1: z.string().optional(), city: z.string().optional(), state: z.string().optional(), postal_code: z.string().optional() }).optional(),
  line_items: z.array(z.object({
    item_ref: z.string().min(1),
    desc: z.string().max(4095).optional(),
    quantity: z.number().positive().optional(),
    rate: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().optional(),
    service_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  })).min(1, 'At least one line item required'),
});

const querySchema = z.object({
  limit: z.coerce.number().max(500).default(100),
  customer_ref: z.string().optional(),
  from_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: z.enum(['paid', 'unpaid', 'overdue', 'all']).default('all'),
});

function authenticate(req: VercelRequest) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return null;
  const key = auth.slice(7);
  if (key.startsWith('ak_test_') || key.startsWith('ak_live_')) {
    return { customerId: key.replace(/^ak_(test|live)_/, 'cust_'), tier: key.startsWith('ak_live_') ? 'builder' : 'starter' };
  }
  return null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }

  const auth = authenticate(req);
  if (!auth) { res.status(401).json({ error: 'Invalid API key' }); return; }

  switch (req.method) {
    case 'GET': return listInvoices(req, res);
    case 'POST': return createInvoice(req, res);
    default: res.status(405).json({ error: 'Method not allowed' });
  }
}

async function listInvoices(req: VercelRequest, res: VercelResponse) {
  const parse = querySchema.safeParse(req.query);
  if (!parse.success) { res.status(400).json({ error: 'Invalid params', details: parse.error.flatten() }); return; }

  res.json({
    data: [
      {
        id: 'qbd_ABC-123',
        txn_id: 'ABC-123',
        customer_ref: '80000001-1234567890',
        customer_name: 'Acme Corp',
        ref_number: 'INV-001',
        txn_date: '2026-06-15',
        due_date: '2026-07-15',
        total_amount: 1750.00,
        balance_remaining: 1750.00,
        status: 'unpaid',
        line_items: [{ item_ref: '1', desc: 'Consulting', quantity: 10, rate: 150 }],
        created_at: '2026-06-15T10:30:00Z',
      },
    ],
    total: 1,
    limit: parse.data.limit,
  });
}

async function createInvoice(req: VercelRequest, res: VercelResponse) {
  const parse = invoiceSchema.safeParse(req.body);
  if (!parse.success) { res.status(422).json({ error: 'Validation failed', details: parse.error.flatten() }); return; }

  const { customer_ref, ref_number, line_items } = parse.data;
  const total = line_items.reduce((sum, li) => sum + (li.amount || (li.quantity || 1) * (li.rate || 0)), 0);
  const txnId = `TXN-${Date.now()}`;

  res.status(201).json({
    id: `qbd_${txnId}`,
    txn_id: txnId,
    customer_ref,
    ref_number: ref_number || `INV-${Date.now()}`,
    total_amount: total,
    balance_remaining: total,
    status: 'unpaid',
    line_items,
    created_at: new Date().toISOString(),
  });
}
