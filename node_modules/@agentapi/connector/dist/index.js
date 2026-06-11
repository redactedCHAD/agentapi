#!/usr/bin/env node
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
// packages/connector/src/index.ts
const connector_1 = require("./connector");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
function loadConfig() {
    // Try config file first
    const configPath = path.join(process.cwd(), 'agentapi.json');
    if (fs.existsSync(configPath)) {
        const raw = fs.readFileSync(configPath, 'utf-8');
        return JSON.parse(raw);
    }
    // Fall back to environment variables
    const apiKey = process.env.AGENTAPI_KEY;
    if (!apiKey) {
        console.error('[connector] Error: Set AGENTAPI_KEY env var or create agentapi.json');
        console.error('[connector] Get your key at https://agentapi.website');
        process.exit(1);
    }
    return {
        apiKey,
        gatewayUrl: process.env.AGENTAPI_GATEWAY || 'wss://api.agentapi.website/ws',
        machineId: process.env.AGENTAPI_MACHINE_ID,
        qbwcPort: parseInt(process.env.AGENTAPI_QBWC_PORT || '8080', 10),
        qbwcUsername: process.env.AGENTAPI_QBWC_USER || 'agentapi',
        qbwcPassword: process.env.AGENTAPI_QBWC_PASS || 'agentapi',
    };
}
async function main() {
    const config = loadConfig();
    const connector = new connector_1.QBConnector({
        apiKey: config.apiKey,
        gatewayUrl: config.gatewayUrl,
        machineId: config.machineId,
        qbwcPort: config.qbwcPort,
        qbwcCredentials: {
            username: config.qbwcUsername || 'agentapi',
            password: config.qbwcPassword || 'agentapi',
        },
    });
    // Handle graceful shutdown
    process.on('SIGINT', async () => {
        console.log('\n[connector] Shutting down...');
        await connector.stop();
        process.exit(0);
    });
    process.on('SIGTERM', async () => {
        await connector.stop();
        process.exit(0);
    });
    await connector.start();
}
main().catch((err) => {
    console.error('[connector] Fatal error:', err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map