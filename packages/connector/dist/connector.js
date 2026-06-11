"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QBConnector = void 0;
// packages/connector/src/connector.ts
const ws_1 = __importDefault(require("ws"));
const uuid_1 = require("uuid");
/**
 * AgentAPI QuickBooks Desktop Connector
 *
 * Runs on the customer's Windows machine alongside QuickBooks Desktop.
 * Opens a WebSocket tunnel to the cloud gateway and translates
 * incoming job messages → qbXML → QuickBooks SDK → JSON response.
 */
class QBConnector {
    constructor(config) {
        this.ws = null;
        this.isRunning = false;
        this.reconnectDelay = 5000;
        this.maxReconnectDelay = 60000;
        this.pingInterval = null;
        this.apiKey = config.apiKey;
        this.gatewayUrl = config.gatewayUrl || 'wss://api.agentapi.website/ws';
        this.machineId = config.machineId || (0, uuid_1.v4)();
        this.qbwcPort = config.qbwcPort || 8080;
        this.qbwcCredentials = config.qbwcCredentials;
    }
    /**
     * Start the connector: connect to cloud gateway + start local QBWC SOAP server.
     */
    async start() {
        console.log('[connector] Starting AgentAPI QuickBooks Desktop Connector');
        console.log(`[connector] Machine ID: ${this.machineId}`);
        console.log(`[connector] Gateway: ${this.gatewayUrl}`);
        console.log(`[connector] QBWC SOAP port: ${this.qbwcPort}`);
        this.isRunning = true;
        // Connect to cloud gateway
        await this.connectWebSocket();
        // Start local QBWC SOAP server
        await this.startQBWCSOAPServer();
        console.log('[connector] Ready. Waiting for jobs...');
    }
    /**
     * Stop the connector gracefully.
     */
    async stop() {
        console.log('[connector] Stopping...');
        this.isRunning = false;
        if (this.pingInterval) {
            clearInterval(this.pingInterval);
            this.pingInterval = null;
        }
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
    }
    // ── WebSocket connection ──
    connectWebSocket() {
        return new Promise((resolve, reject) => {
            const url = `${this.gatewayUrl}?apiKey=${encodeURIComponent(this.apiKey)}&machineId=${encodeURIComponent(this.machineId)}`;
            console.log(`[ws] Connecting to gateway...`);
            this.ws = new ws_1.default(url, {
                handshakeTimeout: 15000,
            });
            this.ws.on('open', () => {
                console.log('[ws] Connected to cloud gateway');
                this.reconnectDelay = 5000; // reset backoff
                // Start heartbeat
                this.pingInterval = setInterval(() => {
                    if (this.ws && this.ws.readyState === ws_1.default.OPEN) {
                        this.ws.send(JSON.stringify({ type: 'ping' }));
                    }
                }, 30000);
                resolve();
            });
            this.ws.on('message', (data) => {
                try {
                    const msg = JSON.parse(data.toString());
                    this.handleMessage(msg);
                }
                catch (e) {
                    console.error('[ws] Failed to parse message:', e);
                }
            });
            this.ws.on('close', (code, reason) => {
                console.warn(`[ws] Connection closed: ${code} ${reason}`);
                if (this.pingInterval) {
                    clearInterval(this.pingInterval);
                    this.pingInterval = null;
                }
                if (this.isRunning) {
                    setTimeout(() => this.connectWebSocket(), this.reconnectDelay);
                    this.reconnectDelay = Math.min(this.reconnectDelay * 2, this.maxReconnectDelay);
                }
            });
            this.ws.on('error', (err) => {
                console.error('[ws] Connection error:', err.message);
                if (!this.ws || this.ws.readyState === ws_1.default.CLOSED) {
                    reject(err);
                }
            });
        });
    }
    handleMessage(msg) {
        switch (msg.type) {
            case 'ping':
                this.ws?.send(JSON.stringify({ type: 'pong' }));
                break;
            case 'job':
                this.handleJob(msg);
                break;
            default:
                console.warn(`[ws] Unknown message type: ${msg.type}`);
        }
    }
    // ── Job execution ──
    async handleJob(jobMsg) {
        const { jobId, entity, operation, qbxmlRequest } = jobMsg;
        console.log(`[job] Received: ${entity}.${operation} (${jobId})`);
        try {
            // If the cloud gateway already computed the qbXML, use it
            // Otherwise, build it locally from fields/filter
            const qbxml = qbxmlRequest || this.buildLocalQbXML(entity, operation, jobMsg.fields, jobMsg.filter);
            // Execute against QuickBooks Desktop via QBWC
            const result = await this.executeQbXML(qbxml);
            this.sendResult(jobId, 'success', result);
        }
        catch (e) {
            console.error(`[job] ${jobId} failed:`, e.message);
            this.sendResult(jobId, 'error', undefined, e.message);
        }
    }
    /**
     * Execute qbXML against QuickBooks Desktop.
     *
     * In production, this calls the QB SDK via edge.js or a native addon.
     * For the MVP, we use the QBWC SOAP approach: the connector acts as
     * the QBWC server, and the local QBWC client (installed with QB) polls it.
     *
     * Alternative for v2: Use node-edge to call QBFC COM objects directly.
     */
    async executeQbXML(qbxml) {
        // TODO: Implement actual QB SDK call
        // For now, return a mock response showing the structure
        console.log(`[qb] Would execute qbXML (${qbxml.length} chars)`);
        // Simulate QB response
        return {
            ListID: `80000001-${Date.now()}`,
            Name: 'Mock Response',
            TimeCreated: new Date().toISOString(),
        };
    }
    /**
     * Build qbXML locally from fields/filter (fallback when cloud doesn't provide it).
     */
    buildLocalQbXML(entity, operation, fields, filter) {
        // Use the qbXML builder library
        // For now, return a minimal valid envelope
        const reqTag = `${entity}${operation}Rq`;
        const retTag = `${entity}${operation}`;
        return `<?xml version="1.0"?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRq onError="stopOnError">
    <${reqTag} requestID="local-${Date.now()}">
      <${retTag}>
        <!-- Local qbXML builder TODO -->
      </${retTag}>
    </${reqTag}>
  </QBXMLMsgsRq>
</QBXML>`;
    }
    sendResult(jobId, status, data, error) {
        if (!this.ws || this.ws.readyState !== ws_1.default.OPEN) {
            console.error('[ws] Cannot send result: not connected');
            return;
        }
        this.ws.send(JSON.stringify({
            type: 'result',
            jobId,
            status,
            data,
            error,
        }));
    }
    // ── Local QBWC SOAP server ──
    /**
     * Start a local HTTP server that implements the QBWC SOAP protocol.
     * QuickBooks Web Connector (installed on the machine with QB) polls this server.
     * This is the bridge between the SOAP world and the WebSocket world.
     */
    async startQBWCSOAPServer() {
        // Using a simple HTTP server for the SOAP endpoint
        const http = require('http');
        const server = http.createServer((req, res) => {
            if (req.method === 'POST' && req.url === '/qbwc') {
                let body = '';
                req.on('data', (chunk) => { body += chunk.toString(); });
                req.on('end', () => {
                    this.handleQBWCRequest(body, res);
                });
            }
            else if (req.method === 'GET') {
                // Health check
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ status: 'ok', machineId: this.machineId }));
            }
            else {
                res.writeHead(404);
                res.end();
            }
        });
        server.listen(this.qbwcPort, '127.0.0.1', () => {
            console.log(`[qbwc] SOAP server listening on 127.0.0.1:${this.qbwcPort}`);
        });
    }
    /**
     * Handle QBWC SOAP requests.
     * Implements the 8 required SOAP methods: serverVersion, clientVersion,
     * authenticate, sendRequestXML, receiveResponseXML, connectionError,
     * getLastError, closeConnection.
     */
    handleQBWCRequest(body, res) {
        // Extract SOAP action from body
        const actionMatch = body.match(/<(\w+)/s);
        const action = actionMatch ? actionMatch[1] : '';
        console.log(`[qbwc] SOAP request: ${action}`);
        let response = '';
        switch (action) {
            case 'serverVersion':
                response = this.soapResponse('serverVersion', '<string>1.0.0</string>');
                break;
            case 'clientVersion':
                response = this.soapResponse('clientVersion', '<string>4.0</string>');
                break;
            case 'authenticate':
                // Return a session ticket (or "nvu" if auth fails)
                const ticket = (0, uuid_1.v4)();
                response = this.soapResponse('authenticate', `<authenticateResult><string>${ticket}</string><string></string></authenticateResult>`);
                break;
            case 'sendRequestXML':
                // Return the next qbXML request, or empty string if done
                response = this.soapResponse('sendRequestXML', '<string></string>');
                break;
            case 'receiveResponseXML':
                response = this.soapResponse('receiveResponseXML', '<int>0</int>');
                break;
            case 'connectionError':
                response = this.soapResponse('connectionError', '<string>Connection error</string>');
                break;
            case 'getLastError':
                response = this.soapResponse('getLastError', '<string></string>');
                break;
            case 'closeConnection':
                response = this.soapResponse('closeConnection', '<string>OK</string>');
                break;
            default:
                response = this.soapResponse('fault', '<string>Unknown SOAP action</string>');
        }
        res.writeHead(200, { 'Content-Type': 'text/xml; charset=utf-8' });
        res.end(response);
    }
    soapResponse(method, body) {
        return `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
               xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <soap:Body>
    <${method}Response xmlns="http://developer.intuit.com/">
      ${body}
    </${method}Response>
  </soap:Body>
</soap:Envelope>`;
    }
}
exports.QBConnector = QBConnector;
//# sourceMappingURL=connector.js.map