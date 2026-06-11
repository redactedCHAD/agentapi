// service.ts — Windows Service wrapper & process watchdog

import { getLogger } from "./logger";

const SERVICE_NAME = "AgentAPI-QBD-Connector";

export class WindowsService {
  constructor(private scriptPath: string, private nodePath?: string) {}
  install(): void {
    getLogger().info("svc: installing", { name: SERVICE_NAME });
    const node = this.nodePath || process.execPath;
    this.runSc(["create", SERVICE_NAME, "binPath=", `"${node}" "${this.scriptPath}"`, "DisplayName=", SERVICE_NAME, "start=", "auto"]);
    this.runSc(["description", SERVICE_NAME, "AgentAPI QBD Connector"]);
  }
  uninstall(): void {
    try { this.runSc(["stop", SERVICE_NAME]); } catch {}
    this.runSc(["delete", SERVICE_NAME]);
  }
  start(): void { this.runSc(["start", SERVICE_NAME]); }
  stop(): void { this.runSc(["stop", SERVICE_NAME]); }
  private runSc(args: string[]): string {
    const { execSync } = require("child_process");
    const cmd = "sc " + args.map(a => a.includes(" ") ? `"${a}"` : a).join(" ");
    return execSync(cmd, { encoding: "utf-8", timeout: 30000 });
  }
}

export class ProcessWatchdog {
  private scriptPath: string;
  private nodePath: string;
  private child: ReturnType<typeof import("child_process").spawn> | null = null;
  private _running = false;
  constructor(scriptPath: string, nodePath?: string) { this.scriptPath = scriptPath; this.nodePath = nodePath || process.execPath; }
  start(): void { this._running = true; this.spawn(); }
  stop(): void { this._running = false; if (this.child) { this.child.kill("SIGTERM"); this.child = null; } }
  private spawn(): void {
    if (!this._running) return;
    this.child = require("child_process").spawn(this.nodePath, [this.scriptPath], { stdio: "inherit", env: process.env });
    this.child.on("exit", (code: number | null) => {
      getLogger().warn("watchdog: exited", { code });
      if (this._running) setTimeout(() => this.spawn(), 5000);
    });
  }
}
