/**
 * Assets Routes
 * Endpoints for asset scouring and management
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { assetRepository } from '../database/asset.repo';
import { queueAssetScourJob } from '../workers/asset-jobs';
import { AssetScourRequest, AssetFilter } from '../models/asset.model';
import { createSuccessResponse, createErrorResponse } from '../models/response.models';
import logger from '../utils/logger';

/**
 * Request schemas
 */
interface ScourAssetsRequest {
  Body: AssetScourRequest;
}

interface GetAssetPoolRequest {
  Querystring: {
    vibe?: string;
    complexity?: string;
    type?: string;
    limit?: number;
  };
}

/**
 * Registers asset routes
 * @param fastify - Fastify instance
 */
export async function registerAssetRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * POST /assets/scour
   * Queues an asset scouring job
   */
  fastify.post<ScourAssetsRequest>(
    '/assets/scour',
    async (request: FastifyRequest<ScourAssetsRequest>, reply: FastifyReply) => {
      try {
        const scourRequest = request.body;

        logger.info({ scourRequest }, 'Queuing asset scour job');

        // Validate input
        if (!scourRequest.filters) {
          return reply.code(400).send(
            createErrorResponse('INVALID_INPUT', 'filters are required')
          );
        }

        // Queue the job
        const jobId = await queueAssetScourJob({
          query: scourRequest.query,
          filters: scourRequest.filters,
          batchSize: scourRequest.batchSize || 20
        });

        reply.code(202).send(
          createSuccessResponse({
            jobId,
            status: 'queued',
            message: 'Asset scouring job queued successfully'
          })
        );
      } catch (error) {
        logger.error({ error }, 'Failed to queue asset scour job');
        reply.code(500).send(
          createErrorResponse('SCOUR_FAILED', 'Failed to queue asset scouring job')
        );
      }
    }
  );

  /**
   * GET /assets/pool
   * Gets filtered assets from the pool
   */
  fastify.get<GetAssetPoolRequest>(
    '/assets/pool',
    async (request: FastifyRequest<GetAssetPoolRequest>, reply: FastifyReply) => {
      try {
        const { vibe, complexity, type, limit } = request.query;

        const filter: AssetFilter = {
          ...(vibe && { vibe: [vibe] }),
          ...(complexity && { complexity: [complexity as any] }),
          ...(type && { types: [type as any] }),
          limit: limit || 50
        };

        const assets = await assetRepository.findMany(filter);

        reply.send(
          createSuccessResponse({
            assets,
            count: assets.length,
            filters: filter
          })
        );
      } catch (error) {
        logger.error({ error }, 'Failed to get asset pool');
        reply.code(500).send(
          createErrorResponse('FETCH_FAILED', 'Failed to fetch asset pool')
        );
      }
    }
  );

  /**
   * GET /assets/metadata/:assetId
   * Gets metadata for a specific asset
   */
  fastify.get<{ Params: { assetId: string } }>(
    '/assets/metadata/:assetId',
    async (request: FastifyRequest<{ Params: { assetId: string } }>, reply: FastifyReply) => {
      try {
        const { assetId } = request.params;

        const asset = await assetRepository.findByAssetId(assetId);

        if (!asset) {
          return reply.code(404).send(
            createErrorResponse('NOT_FOUND', 'Asset not found')
          );
        }

        reply.send(createSuccessResponse(asset));
      } catch (error) {
        logger.error({ error }, 'Failed to get asset metadata');
        reply.code(500).send(
          createErrorResponse('FETCH_FAILED', 'Failed to fetch asset metadata')
        );
      }
    }
  );

  /**
   * GET /assets/stats
   * Gets asset pool statistics
   */
  fastify.get(
    '/assets/stats',
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        // TODO: Implement asset statistics
        // Count by vibe, complexity, type, etc.

        reply.send(
          createSuccessResponse({
            message: 'Asset statistics not yet implemented'
          })
        );
      } catch (error) {
        logger.error({ error }, 'Failed to get asset stats');
        reply.code(500).send(
          createErrorResponse('FETCH_FAILED', 'Failed to fetch asset stats')
        );
      }
    }
  );

  logger.info('Asset routes registered');
}

export default registerAssetRoutes;

