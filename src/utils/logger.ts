// Structured logging utility
import pino, { Logger, LoggerOptions } from 'pino';
import { getConfig } from '../config';

let loggerInstance: Logger | null = null;

export function getLogger(): Logger {
  if (loggerInstance) {
    return loggerInstance;
  }

  const config = getConfig();
  const isDevelopment = config.NODE_ENV === 'development';

  const options: LoggerOptions = {
    level: config.LOG_LEVEL,
    redact: {
      paths: [
        '*.token',
        '*.password',
        '*.secret',
        '*.apiKey',
        '*.authorization',
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers["set-cookie"]',
      ],
      censor: '***REDACTED***',
    },
    transport: isDevelopment
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
  };

  loggerInstance = pino(options);
  return loggerInstance;
}

export function createChildLogger(bindings: Record<string, unknown>): Logger {
  return getLogger().child(bindings);
}