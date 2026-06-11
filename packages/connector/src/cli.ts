#!/usr/bin/env node
import * as path from "path";
import { loadConfig } from "./config";
import { createLogger } from "./logger";
import { WindowsService } from "./service";
const VERSION = "0.1.0";
const cmd = process.argv.slice(2)[0] || "help";
switch (cmd) {
  case "start": require("./index"); break;
  case "install": { const c = loadConfig(); createLogger(c); const s = new WindowsService(path.resolve(__dirname, "index.js")); s.install(); break; }
  case "uninstall": { const c = loadConfig(); createLogger(c); const s = new WindowsService(path.resolve(__dirname, "index.js")); s.uninstall(); break; }
  case "status": console.log(`v${VERSION}  Node ${process.version}  Platform ${process.platform}`); break;
  default: console.log(`AgentAPI QBD Connector v${VERSION}\n\nUsage: cli.js <start|install|uninstall|status|help>`);
}
