// packages/cloud-gateway/src/server.ts
import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { v4 as uuid } from 'uuid';
import type { QBEntity, QBOperation, EntityFields, QueryFilter } from '@agentapi/qbxml';

const app = express();
app.use(express.json());

const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

// ── Types ──
interface ConnectorConnection {
  ws: WebSocket;
  customerId: string;
  machineId: string;
  connectedAt: Date;
  lastPong: Date;
  isAlive: boolean;
}

interface APIKeyRecord {
  customerId: string;
  tier: 'starter' | 'builder' | 'enterprise';
  monthlyLimit: number;
  callsThisMonth: number;
}

interface Job {
  id: string;
  customerId: string;
  entity: QBEntity;
  operation: QBOperation;
  fields?: EntityFields;
  filter?: QueryFilter;
  status: 'pending' | 'sent' | 'done' | 'error';
  qbxmlRequest?: string;
  qbxmlResponse?: string;
  result?: Record<string, unknown>;
  error?: { code: string; message: string };
  createdAt: Date;
  updatedAt: Date;
}

// ── In-memory stores (replace with Redis/PG in production) ──
const connectors = new Map<string, ConnectorConnection>(); // customerId -> connection
const apiKeys = new Map<string, APIKeyRecord>(); // apiKey -> record
const jobs = new Map<string, Job>(); // jobId -> job

// ── WebSocket connection management ──
wss.on('connection', (ws: WebSocket, req) => {
  const url = new URL(req.url || '', `https://${req.headers.host}`);
  const apiKey = url.searchParams.get('apiKey') || '';
  const machineId = url.searchParams.get('machineId') || uuid();

  // Validate API key
  const keyRecord = apiKeys.get(apiKey);
  if (!keyRecord) {
    ws.close(4001, 'Invalid API key');
    return;
  }

  const customerId = keyRecord.customerId;
  console.log(`[ws] Connector connected: customer=${customerId} machine=${machineId}`);

  const conn: ConnectorConnection = {
    ws, customerId, machineId,
    connectedAt: new Date(),
    lastPong: new Date(),
    isAlive: true,
  };
  connectors.set(customerId, conn);

  // Send pending jobs for this customer
  const pendingJobs = Array.from(jobs.values())
    .filter(j => j.customerId === customerId && j.status === 'pending');
  
  for (const job of pendingJobs) {
    sendJob(conn, job);
  }

  ws.on('message', (data: Buffer) => {
    try {
      const msg = JSON.parse(data.toString());
      handleConnectorMessage(customerId, msg);
    } catch (e) {
      console.error('[ws] Invalid message:', e);
    }
  });

  ws.on('pong', () => {
    const c = connectors.get(customerId);
    if (c) { c.isAlive = true; c.lastPong = new Date(); }
  });

  ws.on('close', () => {
    console.log(`[ws] Connector disconnected: customer=${customerId}`);
    connectors.delete(customerId);
  });

  ws.on('error', (err) => {
    console.error(`[ws] Error for customer=${customerId}:`, err.message);
  });
});

// Heartbeat ping every 30s
setInterval(() => {
  wss.clients.forEach((ws) => {
    const conn = Array.from(connectors.values()).find(c => c.ws === ws);
    if (!conn) return;
    if (!conn.isAlive) { ws.terminate(); return; }
    conn.isAlive = false;
    ws.ping();
  });
}, 30000);

// ── Message handlers ──
function handleConnectorMessage(customerId: string, msg: Record<string, unknown>) {
  switch (msg.type) {
    case 'pong':
      const conn = connectors.get(customerId);
      if (conn) conn.lastPong = new Date();
      break;

    case 'result':
      handleJobResult(customerId, msg as { jobId: string; status: string; qbxml?: string; error?: string; data?: Record<string, unknown> });
      break;

    case 'error':
      handleJobError(customerId, msg as { jobId: string; code: string; message: string });
      break;

    default:
      console.warn(`[ws] Unknown message type: ${msg.type}`);
  }
}

function handleJobResult(customerId: string, msg: { jobId: string; status: string; qbxml?: string; error?: string; data?: Record<string, unknown> }) {
  const job = jobs.get(msg.jobId);
  if (!job || job.customerId !== customerId) return;

  job.status = msg.status === 'success' ? 'done' : 'error';
  job.qbxmlResponse = msg.qbxml;
  job.result = msg.data as Record<string, undefined>;
  job.error = msg.error ? { code: 'QB_ERROR', message: msg.error } : undefined;
  job.updatedAt = new Date();

  console.log(`[job] ${job.id} ${job.status}`);
}

function handleJobError(customerId: string, msg: { jobId: string; code: string; message: string }) {
  const job = jobs.get(msg.jobId);
  if (!job) return;
  job.status = 'error';
  job.error = { code: msg.code, message: msg.message };
  job.updatedAt = new Date();
}

function sendJob(conn: ConnectorConnection, job: Job) {
  if (conn.ws.readyState !== WebSocket.OPEN) return;
  job.status = 'sent';
  job.updatedAt = new Date();
  conn.ws.send(JSON.stringify({
    type: 'job',
    jobId: job.id,
    entity: job.entity,
    operation: job.operation,
    qbxmlRequest: job.qbxmlRequest,
    fields: job.fields,
    filter: job.filter,
  }));
}

// ── REST API: middleware ──
function authenticate(req: express.Request, res: express.Response, next: express.NextFunction) {
  const apiKey = req.headers['authorization']?.replace('Bearer ', '') || '';
  const keyRecord = apiKeys.get(apiKey);
  if (!keyRecord) {
    res.status(401).json({ error: 'Invalid API key' });
    return;
  }
  (req as any).customerId = keyRecord.customerId;
  (req as any).apiKey = keyRecord;
  next();
}

function checkRateLimit(req: express.Request, res: express.Response, next: express.NextFunction) {
  const key = (req as any).apiKey as APIKeyRecord;
  if (key.callsThisMonth >= key.monthlyLimit) {
    res.status(429).json({ error: 'Monthly API limit exceeded', upgrade: 'https://agentapi.website/#pricing' });
    return;
  }
  key.callsThisMonth++;
  next();
}

function checkConnectorOnline(req: express.Request, res: express.Response, next: express.NextFunction) {
  const customerId = (req as any).customerId;
  const conn = connectors.get(customerId);
  if (!conn || conn.ws.readyState !== WebSocket.OPEN) {
    res.status(503).json({ error: 'Connector offline', message: 'Install and run the AgentAPI connector on your QuickBooks Desktop machine.', install_url: 'https://agentapi.website/download' });
    return;
  }
  (req as any).connector = conn;
  next();
}

// ── REST API: Customer endpoints ──
app.get('/v1/customers', authenticate, checkRateLimit, checkConnectorOnline, async (req, res) => {
  const customerId = (req as any).customerId;
  const filter: QueryFilter = {
    MaxReturned: parseInt(req.query.limit as string) || 100,
    ActiveStatus: (req.query.active as 'ActiveOnly' | 'InactiveOnly' | 'All') || 'All',
    FromModifiedDate: req.query.from_modified as string,
    ToModifiedDate: req.query.to_modified as string,
    FullName: req.query.name as string,
    ListID: req.query.list_id as string,
  };

  const job = createJob(customerId, 'Customer', 'Query', undefined, filter);
  const conn = (req as any).connector;
  sendJob(conn, job);

  // Wait for result (with timeout)
  const result = await waitForJob(job.id, 30000);
  if (result.status === 'done') {
    res.json({ data: result.result, total: Array.isArray(result.result) ? result.result.length : 1 });
  } else {
    res.status(result.error?.code === 'QB_NOT_FOUND' ? 404 : 502).json({ error: result.error });
  }
});

app.post('/v1/customers', authenticate, checkRateLimit, checkConnectorOnline, async (req, res) => {
  const customerId = (req as any).customerId;
  const job = createJob(customerId, 'Customer', 'Add', req.body as EntityFields);
  const conn = (req as any).connector;
  sendJob(conn, job);

  const result = await waitForJob(job.id, 30000);
  if (result.status === 'done') {
    // Get the ListID from the response to return a clean ID
    const listId = (result.result as any)?.ListID || (result.result as any)?.qb_list_id || job.id;
    res.status(201).json({ id: `qbd_${listId}`, ...result.result });
  } else {
    const status = result.error?.code === 'QB_NAME_EXISTS' ? 409 : result.error?.code === 'QB_VALIDATION_ERROR' ? 422 : 502;
    res.status(status).json({ error: result.error });
  }
});

app.get('/v1/customers/:id', authenticate, checkRateLimit, checkConnectorOnline, async (req, res) => {
  const customerId = (req as any).customerId;
  const job = createJob(customerId, 'Customer', 'Query', undefined, { ListID: req.params.id });
  const conn = (req as any).connector;
  sendJob(conn, job);

  const result = await waitForJob(job.id, 15000);
  if (result.status === 'done') {
    res.json(result.result);
  } else {
    res.status(result.error?.code === 'QB_NOT_FOUND' ? 404 : 502).json({ error: result.error });
  }
});

// ── REST API: Invoice endpoints ──
app.get('/v1/invoices', authenticate, checkRateLimit, checkConnectorOnline, async (req, res) => {
  const customerId = (req as any).customerId;
  const filter: QueryFilter = {
    MaxReturned: parseInt(req.query.limit as string) || 100,
    FromModifiedDate: req.query.from_modified as string,
    ToModifiedDate: req.query.to_modified as string,
    FullName: req.query.customer_name as string,
  };

  const job = createJob(customerId, 'Invoice', 'Query', undefined, filter);
  const conn = (req as any).connector;
  sendJob(conn, job);

  const result = await waitForJob(job.id, 30000);
  if (result.status === 'done') {
    const invoices = Array.isArray(result.result) ? result.result : [result.result];
    res.json({ data: invoices, total: invoices.length });
  } else {
    res.status(502).json({ error: result.error });
  }
});

app.post('/v1/invoices', authenticate, checkRateLimit, checkConnectorOnline, async (req, res) => {
  const customerId = (req as any).customerId;
  const job = createJob(customerId, 'Invoice', 'Add', req.body as EntityFields);
  const conn = (req as any).connector;
  sendJob(conn, job);

  const result = await waitForJob(job.id, 30000);
  if (result.status === 'done') {
    const listId = (result.result as any)?.TxnID || job.id;
    res.status(201).json({ id: `qbd_${listId}`, ...result.result });
  } else {
    const status = result.error?.code === 'QB_VALIDATION_ERROR' ? 422 : 502;
    res.status(status).json({ error: result.error });
  }
});

// ── Health & status ──
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    connectors: connectors.size,
    version: '0.1.0',
  });
});

app.get('/v1/status', authenticate, (req, res) => {
  const customerId = (req as any).customerId;
  const conn = connectors.get(customerId);
  res.json({
    connector_online: !!conn,
    connector_machine_id: conn?.machineId,
    connector_connected_at: conn?.connectedAt,
    connector_last_pong: conn?.lastPong,
  });
});

// ── Helpers ──
function createJob(customerId: string, entity: QBEntity, operation: QBOperation, fields?: EntityFields, filter?: QueryFilter): Job {
  const job: Job = {
    id: `job_${uuid()}`,
    customerId, entity, operation, fields, filter,
    status: 'pending',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  jobs.set(job.id, job);
  return job;
}

function waitForJob(jobId: string, timeoutMs: number): Promise<Job> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const check = () => {
      const job = jobs.get(jobId);
      if (!job) { reject(new Error('Job not found')); return; }
      if (job.status === 'done' || job.status === 'error') { resolve(job); return; }
      if (Date.now() - start > timeoutMs) {
        job.status = 'error';
        job.error = { code: 'TIMEOUT', message: `'${job.entity}${job.operation}' timed out after ${timeoutMs}ms` };
        resolve(job);
        return;
      }
      setTimeout(check, 100);
    };
    check();
  });
}

// ── Seed test data ──
apiKeys.set('ak_test_demo123', {
  customerId: 'cust_demo',
  tier: 'builder',
  monthlyLimit: 50000,
  callsThisMonth: 0,
});

// ── Start server ──
const PORT = parseInt(process.env.PORT || '3001', 10);
server.listen(PORT, () => {
  console.log(`[gateway] Listening on :${PORT}`);
  console.log(`[gateway] WebSocket endpoint: ws://localhost:${PORT}/ws`);
  console.log(`[gateway] Test API key: ak_test_demo123 (customer: cust_demo)`);
});
