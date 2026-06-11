#!/usr/bin/env node
"use strict";
// cli.ts — Command-line interface for the AgentAPI QBD Connector
// Usage:
//   node cli.js start        — run connector in foreground
//   node cli.js install      — install as Windows service
//   node cli.js uninstall    — remove Windows service
//   node cli.js status       — show machine ID and version
//   node cli.js generate-id  — generate and display a machine ID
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
const path = __importStar(require("path"));
const config_1 = require("./config");
const logger_1 = require("./logger");
const service_1 = require("./service");
const VERSION = "0.1.0";
const args = process.argv.slice(2);
const command = args[0] || "help";
switch (command) {
    case "start": {
        // Import and run the main module
        require("./index");
        break;
    }
    case "install": {
        const config = (0, config_1.loadConfig)();
        (0, logger_1.createLogger)(config);
        const script = path.resolve(__dirname, "index.js");
        const svc = new service_1.WindowsService({
            scriptPath: script,
            nodePath: process.execPath,
            workingDir: __dirname,
        });
        svc.install();
        console.log('Service installed. Run "sc start AgentAPI-QBD-Connector" or "node cli.js start" to run.');
        break;
    }
    case "uninstall": {
        const config = (0, config_1.loadConfig)();
        (0, logger_1.createLogger)(config);
        const script = path.resolve(__dirname, "index.js");
        const svc = new service_1.WindowsService({
            scriptPath: script,
            nodePath: process.execPath,
            workingDir: __dirname,
        });
        svc.uninstall();
        console.log('Service uninstalled. Run "sc delete AgentAPI-QBD-Connector" if needed.');
        break;
    }
    case "status": {
        const { machineIdSync } = require("node-machine-id");
        console.log(`AgentAPI QBD Connector v${VERSION}`);
        console.log(`Machine ID: ${machineIdSync({ original: true })}`);
        console.log(`Node: ${process.version}`);
        console.log(`Platform: ${process.platform}`);
        break;
    }
    case "generate-id": {
        const { machineIdSync } = require("node-machine-id");
        const id = machineIdSync({ original: true });
        console.log(`Machine ID: ${id}`);
        console.log(`Set AGENTAPI_MACHINE_ID=${id} in your environment or .env file.`);
        break;
    }
    case "help":
    default: {
        console.log(`AgentAPI QBD Connector v${VERSION}`);
        console.log("");
        console.log("Usage: node cli.js <command> [options]");
        console.log("");
        console.log("Commands:");
        console.log("  start        Run the connector in foreground");
        console.log("  install      Install as Windows service (requires admin)");
        console.log("  uninstall    Remove Windows service (requires admin)");
        console.log("  status       Show connector info");
        console.log("  generate-id  Display a machine ID for this computer");
        console.log("  help         Show this help");
        console.log("");
        console.log("Environment variables:");
        console.log("  AGENTAPI_KEY          API key for authentication");
        console.log("  AGENTAPI_WS_URL       WebSocket endpoint URL");
        console.log("  AGENTAPI_MACHINE_ID   Unique machine identifier");
        console.log("  AGENTAPI_LOG_LEVEL    Log level (debug|info|warn|error)");
        break;
    }
}
//# sourceMappingURL=cli.js.map