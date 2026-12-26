import { pino } from "pino";
import type { Logger } from "./types.js";

export function createLogger(options: { level?: string; pretty?: boolean } = {}): Logger {
  const logger = pino({
    level: options.level ?? process.env.LOG_LEVEL ?? "info",
    transport:
      options.pretty && process.env.NODE_ENV !== "production"
        ? { target: "pino-pretty", options: { colorize: true } }
        : undefined,
  });

  return {
    info: (message: string, meta?: Record<string, unknown>) => (meta ? logger.info(meta, message) : logger.info(message)),
    warn: (message: string, meta?: Record<string, unknown>) => (meta ? logger.warn(meta, message) : logger.warn(message)),
    error: (message: string, meta?: Record<string, unknown>) => (meta ? logger.error(meta, message) : logger.error(message)),
    debug: (message: string, meta?: Record<string, unknown>) => (meta ? logger.debug(meta, message) : logger.debug(message)),
  };
}