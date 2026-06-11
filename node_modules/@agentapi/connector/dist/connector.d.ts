import type { QBWCCredentials } from '@agentapi/qbxml';
/**
 * AgentAPI QuickBooks Desktop Connector
 *
 * Runs on the customer's Windows machine alongside QuickBooks Desktop.
 * Opens a WebSocket tunnel to the cloud gateway and translates
 * incoming job messages → qbXML → QuickBooks SDK → JSON response.
 */
export declare class QBConnector {
    private ws;
    private machineId;
    private apiKey;
    private gatewayUrl;
    private isRunning;
    private reconnectDelay;
    private maxReconnectDelay;
    private pingInterval;
    private qbwcPort;
    private qbwcCredentials;
    constructor(config: {
        apiKey: string;
        gatewayUrl?: string;
        machineId?: string;
        qbwcPort?: number;
        qbwcCredentials: QBWCCredentials;
    });
    /**
     * Start the connector: connect to cloud gateway + start local QBWC SOAP server.
     */
    start(): Promise<void>;
    /**
     * Stop the connector gracefully.
     */
    stop(): Promise<void>;
    private connectWebSocket;
    private handleMessage;
    private handleJob;
    /**
     * Execute qbXML against QuickBooks Desktop.
     *
     * In production, this calls the QB SDK via edge.js or a native addon.
     * For the MVP, we use the QBWC SOAP approach: the connector acts as
     * the QBWC server, and the local QBWC client (installed with QB) polls it.
     *
     * Alternative for v2: Use node-edge to call QBFC COM objects directly.
     */
    private executeQbXML;
    /**
     * Build qbXML locally from fields/filter (fallback when cloud doesn't provide it).
     */
    private buildLocalQbXML;
    private sendResult;
    /**
     * Start a local HTTP server that implements the QBWC SOAP protocol.
     * QuickBooks Web Connector (installed on the machine with QB) polls this server.
     * This is the bridge between the SOAP world and the WebSocket world.
     */
    private startQBWCSOAPServer;
    /**
     * Handle QBWC SOAP requests.
     * Implements the 8 required SOAP methods: serverVersion, clientVersion,
     * authenticate, sendRequestXML, receiveResponseXML, connectionError,
     * getLastError, closeConnection.
     */
    private handleQBWCRequest;
    private soapResponse;
}
//# sourceMappingURL=connector.d.ts.map