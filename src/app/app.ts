// Main Fastify Application Setup
import Fastify, { FastifyInstance } from 'fastify';
import { getConfig } from '../config';
import { getLogger } from '../utils/logger';
import codeReviewRoutes from '../routes/codeReview.routes';
import { sourceControlFactory } from '../factories/sourceControl.factory';
import { aiProviderFactory } from '../factories/aiProvider.factory';

export async function buildApp(): Promise<FastifyInstance> {
  const config = getConfig();
  const logger = getLogger();

  const app = Fastify({
    logger: config.NODE_ENV === 'development' ? {
      level: config.LOG_LEVEL,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      },
    } : false,
    trustProxy: true,
    bodyLimit: 1048576, // 1MB limit
  });

  // Register Swagger
  await app.register(import('@fastify/swagger'), {
    openapi: {
      info: {
        title: 'AI Code Review Agent API',
        description: 'Automated code review API for Bitbucket, Azure DevOps, GitHub, and GitHub Enterprise',
        version: '1.0.0',
      },
      servers: [
        {
          url: `http://localhost:${config.PORT}`,
          description: 'Development server',
        },
      ],
      tags: [
        { name: 'Health', description: 'Health check endpoints' },
        { name: 'Code Review', description: 'Code review operations' },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
          },
        },
      },
    },
  });

  // Register Swagger UI
  await app.register(import('@fastify/swagger-ui'), {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
    staticCSP: true,
  });

  // Register routes
  await app.register(codeReviewRoutes);

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down gracefully');
    
    try {
      await sourceControlFactory.closeAll();
      await aiProviderFactory.close();
      await app.close();
      logger.info('Graceful shutdown complete');
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, 'Error during shutdown');
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  return app;
}