// Logger — structured logging using winston

import * as winston from "winston";
import type { ConnectorConfig } from "./config";

let loggerInstance: winston.Logger | null = null;

export function createLogger(cfg: ConnectorConfig): winston.Logger {
  if (loggerInstance) return loggerInstance;
  const transports: winston.transport[] = [new winston.transports.Console()];
  if (cfg.logFile) transports.push(new winston.transports.File({ filename: cfg.logFile }));
  loggerInstance = winston.createLogger({
    level: cfg.logLevel,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.printf(({ timestamp, level, message, ...meta }) => {
        const metaStr = Object.keys(meta).length ? " " + JSON.stringify(meta) : "";
        return `[${timestamp}] ${level.toUpperCase()}: ${message}${metaStr}`;
      })
    ),
    transports,
  });
  return loggerInstance;
}

export function getLogger(): winston.Logger {
  if (!loggerInstance) throw new Error("Logger not initialized — call createLogger first");
  return loggerInstance;
}
