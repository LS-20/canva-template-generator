/**
 * Main Application Entry Point
 * Initializes and starts the Fastify server
 */

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { config } from './config/settings';
import { connectDatabase, disconnectDatabase } from './database/prisma';
import { QueueRegistry } from './workers/queue';
import { initializeAssetJobsWorker } from './workers/asset-jobs';
import { initializeGenerationJobsWorkers } from './workers/generation-jobs';
import logger from './utils/logger';

// Route imports
import { registerHealthCheckRoutes } from './routes/healthcheck.routes';
import { registerTemplateRoutes } from './routes/template.routes';
import { registerFingerprintRoutes } from './routes/fingerprint.routes';
import { registerAssetRoutes } from './routes/assets.routes';
import { registerGenerationRoutes } from './routes/generation.routes';

/**
 * Creates and configures the Fastify application
 */
async function createApp() {
  const app = Fastify({
    logger: false, // Using custom logger
    requestIdLogLabel: 'requestId',
    disableRequestLogging: false,
    trustProxy: true
  });

  // Register plugins
  await app.register(cors, {
    origin: config.server.isDevelopment ? '*' : false,
    credentials: true
  });

  await app.register(helmet, {
    contentSecurityPolicy: false
  });

  // Global error handler
  app.setErrorHandler((error, request, reply) => {
    logger.error(
      {
        error,
        requestId: request.id,
        url: request.url,
        method: request.method
      },
      'Request error'
    );

    const statusCode = error.statusCode || 500;
    const message = config.server.isDevelopment
      ? error.message
      : 'Internal server error';

    reply.code(statusCode).send({
      success: false,
      error: {
        code: error.name || 'INTERNAL_ERROR',
        message,
        ...(config.server.isDevelopment && { stack: error.stack })
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: request.id
      }
    });
  });

  // Request logging
  app.addHook('onRequest', async (request, reply) => {
    logger.info(
      {
        requestId: request.id,
        method: request.method,
        url: request.url
      },
      'Incoming request'
    );
  });

  app.addHook('onResponse', async (request, reply) => {
    logger.info(
      {
        requestId: request.id,
        method: request.method,
        url: request.url,
        statusCode: reply.statusCode,
        responseTime: reply.getResponseTime()
      },
      'Request completed'
    );
  });

  // Register routes
  await registerHealthCheckRoutes(app);
  await registerTemplateRoutes(app);
  await registerFingerprintRoutes(app);
  await registerAssetRoutes(app);
  await registerGenerationRoutes(app);

  // Root endpoint
  app.get('/', async (request, reply) => {
    reply.send({
      name: 'Canva Template Generator API',
      version: '1.0.0',
      status: 'running',
      timestamp: new Date().toISOString(),
      endpoints: {
        health: '/health',
        templates: '/templates',
        fingerprint: '/fingerprint',
        assets: '/assets',
        generation: '/generate'
      }
    });
  });

  return app;
}

/**
 * Initializes background workers
 */
function initializeWorkers() {
  if (config.server.isDevelopment || process.env.ENABLE_WORKERS === 'true') {
    logger.info('Initializing background workers');
    
    initializeAssetJobsWorker();
    initializeGenerationJobsWorkers();
    
    logger.info('Background workers initialized');
  } else {
    logger.info('Workers disabled (set ENABLE_WORKERS=true to enable)');
  }
}

/**
 * Graceful shutdown handler
 */
async function gracefulShutdown(signal: string, app: any) {
  logger.info({ signal }, 'Received shutdown signal');

  try {
    // Stop accepting new requests
    await app.close();
    logger.info('Fastify server closed');

    // Close queue connections
    await QueueRegistry.closeAll();
    logger.info('Queue connections closed');

    // Disconnect database
    await disconnectDatabase();
    logger.info('Database disconnected');

    logger.info('Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    logger.error({ error }, 'Error during graceful shutdown');
    process.exit(1);
  }
}

/**
 * Main application startup
 */
async function main() {
  try {
    logger.info('Starting Canva Template Generator');
    logger.info({
      env: config.server.env,
      port: config.server.port,
      host: config.server.host
    }, 'Configuration loaded');

    // Connect to database
    await connectDatabase();

    // Create and start server
    const app = await createApp();

    await app.listen({
      port: config.server.port,
      host: config.server.host
    });

    logger.info(
      {
        port: config.server.port,
        host: config.server.host
      },
      '🚀 Server is running'
    );

    // Initialize workers
    initializeWorkers();

    // Setup graceful shutdown
    const signals: NodeJS.Signals[] = ['SIGTERM', 'SIGINT'];
    signals.forEach(signal => {
      process.on(signal, () => gracefulShutdown(signal, app));
    });

    // Handle uncaught errors
    process.on('uncaughtException', (error) => {
      logger.fatal({ error }, 'Uncaught exception');
      gracefulShutdown('uncaughtException', app);
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.fatal({ reason, promise }, 'Unhandled rejection');
      gracefulShutdown('unhandledRejection', app);
    });

  } catch (error) {
    logger.fatal({ error }, 'Failed to start application');
    process.exit(1);
  }
}

// Start the application
main();

