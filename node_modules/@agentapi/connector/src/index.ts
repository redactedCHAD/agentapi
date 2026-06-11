#!/usr/bin/env node
// packages/connector/src/index.ts
import { QBConnector } from './connector';
import * as fs from 'fs';
import * as path from 'path';

interface ConnectorConfig {
  apiKey: string;
  gatewayUrl?: string;
  machineId?: string;
  qbwcPort?: number;
  qbwcUsername?: string;
  qbwcPassword?: string;
}

function loadConfig(): ConnectorConfig {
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

  const connector = new QBConnector({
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
