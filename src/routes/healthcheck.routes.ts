/**
 * Health Check Routes
 * System health monitoring endpoints
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { checkDatabaseHealth } from '../database/prisma';
import { QueueRegistry } from '../workers/queue';
import { createSuccessResponse } from '../models/response.models';
import { HealthCheckResponse } from '../models/response.models';
import logger from '../utils/logger';

/**
 * Registers health check routes
 * @param fastify - Fastify instance
 */
export async function registerHealthCheckRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * GET /health
   * Basic health check
   */
  fastify.get('/health', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const startTime = Date.now();

      // Check database
      const dbHealthy = await checkDatabaseHealth();

      // Check Redis
      const redisHealthy = await QueueRegistry.checkHealth();

      const responseTime = Date.now() - startTime;

      const status = dbHealthy && redisHealthy ? 'healthy' : 'unhealthy';

      const response: HealthCheckResponse = {
        status,
        timestamp: new Date().toISOString(),
        services: {
          database: {
            status: dbHealthy ? 'up' : 'down',
            responseTime: responseTime / 2
          },
          redis: {
            status: redisHealthy ? 'up' : 'down',
            responseTime: responseTime / 2
          }
        },
        uptime: process.uptime(),
        version: '1.0.0'
      };

      const statusCode = status === 'healthy' ? 200 : 503;

      reply.code(statusCode).send(createSuccessResponse(response));
    } catch (error) {
      logger.error({ error }, 'Health check failed');
      reply.code(503).send({
        success: false,
        error: {
          code: 'HEALTH_CHECK_FAILED',
          message: 'Health check failed'
        }
      });
    }
  });

  /**
   * GET /ping
   * Simple ping endpoint
   */
  fastify.get('/ping', async (request: FastifyRequest, reply: FastifyReply) => {
    reply.send({ pong: true, timestamp: new Date().toISOString() });
  });

  logger.info('Health check routes registered');
}

export default registerHealthCheckRoutes;

