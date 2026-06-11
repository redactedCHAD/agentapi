// updater.ts — auto-update checker

import * as https from "https";
import * as http from "http";
import * as fs from "fs";
import * as path from "path";
import { getLogger } from "./logger";

export interface UpdateManifest { version: string; url: string; sha256?: string; }

export class Updater {
  private opts: { manifestUrl: string; checkIntervalMs: number; currentVersion: string; installDir: string };
  private timer: NodeJS.Timeout | null = null;
  constructor(opts: { manifestUrl: string; checkIntervalMs: number; currentVersion: string; installDir: string }) { this.opts = opts; }
  start(): void { this.check(); this.timer = setInterval(() => this.check(), this.opts.checkIntervalMs); }
  stop(): void { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  async check(): Promise<UpdateManifest | null> {
    try {
      const m = await this.fetchManifest();
      if (!m) return null;
      if (this.isNewer(m.version, this.opts.currentVersion)) { getLogger().info("updater: new version", { version: m.version }); return m; }
      return null;
    } catch (err: unknown) { getLogger().warn("updater: check failed", { err: String(err) }); return null; }
  }
  async applyUpdate(m: UpdateManifest): Promise<boolean> {
    try {
      const dest = path.join(this.opts.installDir, `update-${m.version}.exe`);
      await this.downloadFile(m.url, dest);
      return true;
    } catch { getLogger().error("updater: apply failed"); return false; }
  }
  private fetchManifest(): Promise<UpdateManifest | null> {
    return new Promise((resolve, reject) => {
      const mod = this.opts.manifestUrl.startsWith("https") ? https : http;
      mod.get(this.opts.manifestUrl, res => {
        if (res.statusCode !== 200) { res.resume(); reject(new Error(`HTTP ${res.statusCode}`)); return; }
        let d = ""; res.on("data", c => d += c); res.on("end", () => { try { resolve(JSON.parse(d)); } catch { reject(new Error("Invalid JSON")); } });
      }).on("error", reject);
    });
  }
  private downloadFile(url: string, dest: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const mod = url.startsWith("https") ? https : http;
      mod.get(url, res => {
        if (res.statusCode !== 200) { res.resume(); reject(new Error(`HTTP ${res.statusCode}`)); return; }
        const s = fs.createWriteStream(dest); res.pipe(s); s.on("finish", () => { s.close(); resolve(); }); s.on("error", e => { fs.unlink(dest, () => {}); reject(e); });
      }).on("error", reject);
    });
  }
  private isNewer(latest: string, current: string): boolean {
    const parse = (v: string) => v.split(".").map(Number);
    const [lM, lmi, lp] = parse(latest); const [cM, cmi, cp] = parse(current);
    if (lM !== cM) return lM > cM; if (lmi !== cmi) return lmi > cmi; return lp > cp;
  }
}
