"use strict";
// service.ts — Windows Service wrapper using node.js Service Framework pattern
// On Windows, uses the `node.js` approach: a wrapper that can be installed/uninstalled
// via `node service.js install` / `node service.js uninstall`.
// Uses the `winser` / PM2-like approach for process management.
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProcessWatchdog = exports.WindowsService = void 0;
const child_process_1 = require("child_process");
const logger_1 = require("./logger");
const SERVICE_NAME = "AgentAPI-QBD-Connector";
const DISPLAY_NAME = "AgentAPI QuickBooks Desktop Connector";
const DESCRIPTION = "Maintains the WebSocket tunnel between AgentAPI cloud and QuickBooks Desktop.";
class WindowsService {
    constructor(opts) {
        this.opts = opts;
    }
    /** Install the service (requires admin). */
    install() {
        (0, logger_1.getLogger)().info("service: installing Windows service", { name: SERVICE_NAME });
        // Use node.js's built-in service registration via SC command
        const nodeExe = this.opts.nodePath || process.execPath;
        const script = this.opts.scriptPath;
        const args = (this.opts.args || []).join(" ");
        const command = `"${nodeExe}" "${script}" ${args}`;
        this.runScCommand([
            "create",
            SERVICE_NAME,
            "binPath=",
            command,
            "DisplayName=",
            DISPLAY_NAME,
            "start=",
            "auto",
        ]);
        this.runScCommand(["description", SERVICE_NAME, DESCRIPTION]);
        (0, logger_1.getLogger)().info("service: installed successfully");
    }
    /** Uninstall the service (requires admin). */
    uninstall() {
        (0, logger_1.getLogger)().info("service: stopping and removing", { name: SERVICE_NAME });
        try {
            this.runScCommand(["stop", SERVICE_NAME]);
        }
        catch {
            // may already be stopped
        }
        this.runScCommand(["delete", SERVICE_NAME]);
        (0, logger_1.getLogger)().info("service: uninstalled");
    }
    /** Start the service. */
    start() {
        (0, logger_1.getLogger)().info("service: starting", { name: SERVICE_NAME });
        this.runScCommand(["start", SERVICE_NAME]);
    }
    /** Stop the service. */
    stop() {
        (0, logger_1.getLogger)().info("service: stopping", { name: SERVICE_NAME });
        this.runScCommand(["stop", SERVICE_NAME]);
    }
    /** Run a SC (Service Control) command. */
    runScCommand(args) {
        const { execSync } = require("child_process");
        const cmd = "sc " + args.map((a) => (a.includes(" ") ? `"${a}"` : a)).join(" ");
        (0, logger_1.getLogger)().debug("service: running", { cmd });
        try {
            return execSync(cmd, { encoding: "utf-8", timeout: 30000 });
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            (0, logger_1.getLogger)().error("service: SC command failed", { cmd, err: msg });
            throw err;
        }
    }
}
exports.WindowsService = WindowsService;
/**
 * Simple process watchdog — if the main process exits, restart it.
 * This is the non-service-mode runner (for development or PM2 usage).
 */
class ProcessWatchdog {
    constructor(scriptPath, nodePath) {
        this.child = null;
        this._running = false;
        this.scriptPath = scriptPath;
        this.nodePath = nodePath || process.execPath;
    }
    start() {
        this._running = true;
        this.spawn();
    }
    stop() {
        this._running = false;
        if (this.child) {
            this.child.kill("SIGTERM");
            this.child = null;
        }
    }
    spawn() {
        if (!this._running)
            return;
        (0, logger_1.getLogger)().info("watchdog: spawning connector process");
        this.child = (0, child_process_1.spawn)(this.nodePath, [this.scriptPath], {
            stdio: "inherit",
            env: process.env,
        });
        this.child.on("exit", (code) => {
            (0, logger_1.getLogger)().warn("watchdog: connector exited", { code });
            if (this._running) {
                setTimeout(() => this.spawn(), 5000);
            }
        });
    }
}
exports.ProcessWatchdog = ProcessWatchdog;
//# sourceMappingURL=service.js.map