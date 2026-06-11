"use strict";
// updater.ts — auto-update checker
// Checks a manifest URL on startup and at intervals, downloads new version if available.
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
exports.Updater = void 0;
const https = __importStar(require("https"));
const http = __importStar(require("http"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const logger_1 = require("./logger");
class Updater {
    constructor(opts) {
        this.timer = null;
        this.opts = opts;
    }
    /** Start periodic update checks. */
    start() {
        (0, logger_1.getLogger)().info("updater: starting", { manifestUrl: this.opts.manifestUrl });
        this.check();
        this.timer = setInterval(() => this.check(), this.opts.checkIntervalMs);
    }
    /** Stop periodic checks. */
    stop() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }
    /** Check the manifest URL for a new version. */
    async check() {
        (0, logger_1.getLogger)().debug("updater: checking for updates");
        try {
            const manifest = await this.fetchManifest();
            if (!manifest)
                return null;
            if (this.isNewer(manifest.version, this.opts.currentVersion)) {
                (0, logger_1.getLogger)().info("updater: new version available", {
                    current: this.opts.currentVersion,
                    latest: manifest.version,
                });
                return manifest;
            }
            (0, logger_1.getLogger)().debug("updater: up to date", { version: this.opts.currentVersion });
            return null;
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            (0, logger_1.getLogger)().warn("updater: check failed", { err: msg });
            return null;
        }
    }
    /**
     * Download and apply an update.
     * In Electron context, this delegates to electron-updater.
     * For service mode, downloads the binary and swaps it.
     */
    async applyUpdate(manifest) {
        (0, logger_1.getLogger)().info("updater: applying update", { version: manifest.version });
        try {
            const downloadPath = path.join(this.opts.installDir, `update-${manifest.version}.exe`);
            await this.downloadFile(manifest.url, downloadPath);
            if (manifest.sha256) {
                const hash = await this.sha256File(downloadPath);
                if (hash !== manifest.sha256) {
                    throw new Error(`Integrity check failed: expected ${manifest.sha256}, got ${hash}`);
                }
            }
            (0, logger_1.getLogger)().info("updater: update downloaded", { path: downloadPath });
            // The actual restart/swap is handled by the service wrapper or electron-updater
            return true;
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            (0, logger_1.getLogger)().error("updater: apply failed", { err: msg });
            return false;
        }
    }
    // ── Private ────────────────────────────────────────────────────────────
    fetchManifest() {
        return new Promise((resolve, reject) => {
            const mod = this.opts.manifestUrl.startsWith("https") ? https : http;
            mod
                .get(this.opts.manifestUrl, (res) => {
                if (res.statusCode !== 200) {
                    res.resume();
                    reject(new Error(`Manifest HTTP ${res.statusCode}`));
                    return;
                }
                let data = "";
                res.on("data", (chunk) => (data += chunk.toString()));
                res.on("end", () => {
                    try {
                        resolve(JSON.parse(data));
                    }
                    catch {
                        reject(new Error("Invalid manifest JSON"));
                    }
                });
            })
                .on("error", reject);
        });
    }
    downloadFile(url, dest) {
        return new Promise((resolve, reject) => {
            const mod = url.startsWith("https") ? https : http;
            mod
                .get(url, (res) => {
                if (res.statusCode !== 200) {
                    res.resume();
                    reject(new Error(`Download HTTP ${res.statusCode}`));
                    return;
                }
                const stream = fs.createWriteStream(dest);
                res.pipe(stream);
                stream.on("finish", () => {
                    stream.close();
                    resolve();
                });
                stream.on("error", (err) => {
                    fs.unlink(dest, () => { });
                    reject(err);
                });
            })
                .on("error", reject);
        });
    }
    sha256File(filePath) {
        return new Promise((resolve, reject) => {
            const crypto = require("crypto");
            const stream = fs.createReadStream(filePath);
            const hash = crypto.createHash("sha256");
            stream.pipe(hash);
            hash.on("data", (d) => resolve(d.toString("hex")));
            hash.on("error", reject);
        });
    }
    isNewer(latest, current) {
        const parse = (v) => v.split(".").map(Number);
        const [lMajor, lMinor, lPatch] = parse(latest);
        const [cMajor, cMinor, cPatch] = parse(current);
        if (lMajor !== cMajor)
            return lMajor > cMajor;
        if (lMinor !== cMinor)
            return lMinor > cMinor;
        return lPatch > cPatch;
    }
}
exports.Updater = Updater;
//# sourceMappingURL=updater.js.map