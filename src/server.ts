// Application Entry Point
import 'dotenv/config';
import { buildApp } from './app/app';
import { getConfig } from './config';
import { loadConfig, validateRequiredConfig } from './config';
import { getLogger } from './utils/logger';

// Load and validate configuration
loadConfig();
validateRequiredConfig();

const config = getConfig();
const logger = getLogger();

async function start(): Promise<void> {
  try {
    logger.info('Starting AI Code Review Agent');
    logger.info({ config: config }, 'Configuration loaded');

    const app = await buildApp();

    await app.listen({ port: config.PORT, host: '0.0.0.0' });

    logger.info({ port: config.PORT }, 'Server started successfully');
    logger.info(`Swagger UI available at http://localhost:${config.PORT}/docs`);
  } catch (error) {
    logger.error({ err: error }, 'Failed to start server');
    process.exit(1);
  }
}

start();