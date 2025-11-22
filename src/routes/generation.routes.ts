/**
 * Generation Routes
 * Endpoints for variation generation and rendering
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import getPrismaClient from '../database/prisma';
import { assetRepository } from '../database/asset.repo';
import AssetPoolService from '../services/asset-pool.service';
import VariationGeneratorService from '../services/variation-generator.service';
import { 
  queueGenerateVariationJob, 
  queueRenderDesignJob 
} from '../workers/generation-jobs';
import { getJobStatus, QueueName } from '../workers/queue';
import { GenerationRequest } from '../models/variation.model';
import { createSuccessResponse, createErrorResponse } from '../models/response.models';
import logger from '../utils/logger';

const prisma = getPrismaClient();
const assetPoolService = new AssetPoolService(assetRepository);
const variationGeneratorService = new VariationGeneratorService(assetPoolService);

/**
 * Request schemas
 */
interface GenerateVariationsRequest {
  Body: GenerationRequest;
}

interface GetJobStatusRequest {
  Params: {
    jobId: string;
  };
}

interface RenderVariationRequest {
  Body: {
    variationId: string;
    format?: 'png' | 'pdf' | 'jpg';
  };
}

/**
 * Registers generation routes
 * @param fastify - Fastify instance
 */
export async function registerGenerationRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * POST /generate/variations
   * Generates template variations
   */
  fastify.post<GenerateVariationsRequest>(
    '/generate/variations',
    async (request: FastifyRequest<GenerateVariationsRequest>, reply: FastifyReply) => {
      try {
        const genRequest = request.body;

        logger.info({ templateId: genRequest.templateId }, 'Generating variations');

        // Validate template exists
        const template = await prisma.template.findUnique({
          where: { id: genRequest.templateId }
        });

        if (!template) {
          return reply.code(404).send(
            createErrorResponse('NOT_FOUND', 'Template not found')
          );
        }

        if (!template.fingerprint) {
          return reply.code(400).send(
            createErrorResponse('NO_FINGERPRINT', 'Template has not been analyzed yet')
          );
        }

        // Generate variations
        const result = await variationGeneratorService.generateVariations(genRequest);

        // Queue jobs for each variation
        for (const variationId of result.variationIds) {
          await queueGenerateVariationJob({
            templateId: genRequest.templateId,
            variationId,
            fingerprintHash: '' // Will be set in job processor
          });
        }

        reply.code(202).send(createSuccessResponse(result));
      } catch (error) {
        logger.error({ error }, 'Failed to generate variations');
        reply.code(500).send(
          createErrorResponse('GENERATION_FAILED', 'Failed to generate variations')
        );
      }
    }
  );

  /**
   * POST /generate/render
   * Renders a variation to Canva design
   */
  fastify.post<RenderVariationRequest>(
    '/generate/render',
    async (request: FastifyRequest<RenderVariationRequest>, reply: FastifyReply) => {
      try {
        const { variationId, format } = request.body;

        logger.info({ variationId }, 'Queueing render job');

        // Validate variation exists
        const variation = await prisma.variation.findUnique({
          where: { id: variationId }
        });

        if (!variation) {
          return reply.code(404).send(
            createErrorResponse('NOT_FOUND', 'Variation not found')
          );
        }

        // Queue render job
        const jobId = await queueRenderDesignJob({
          variationId,
          format
        });

        reply.code(202).send(
          createSuccessResponse({
            jobId,
            variationId,
            status: 'queued',
            message: 'Render job queued successfully'
          })
        );
      } catch (error) {
        logger.error({ error }, 'Failed to queue render job');
        reply.code(500).send(
          createErrorResponse('RENDER_FAILED', 'Failed to queue render job')
        );
      }
    }
  );

  /**
   * GET /generate/status/:jobId
   * Gets job status
   */
  fastify.get<GetJobStatusRequest>(
    '/generate/status/:jobId',
    async (request: FastifyRequest<GetJobStatusRequest>, reply: FastifyReply) => {
      try {
        const { jobId } = request.params;

        // Try to find job in different queues
        let jobStatus = await getJobStatus(QueueName.GENERATE_VARIATION, jobId);
        
        if (!jobStatus) {
          jobStatus = await getJobStatus(QueueName.RENDER_DESIGN, jobId);
        }

        if (!jobStatus) {
          return reply.code(404).send(
            createErrorResponse('NOT_FOUND', 'Job not found')
          );
        }

        reply.send(createSuccessResponse(jobStatus));
      } catch (error) {
        logger.error({ error }, 'Failed to get job status');
        reply.code(500).send(
          createErrorResponse('FETCH_FAILED', 'Failed to fetch job status')
        );
      }
    }
  );

  /**
   * GET /generate/variations/:variationId
   * Gets a variation by ID
   */
  fastify.get<{ Params: { variationId: string } }>(
    '/generate/variations/:variationId',
    async (request: FastifyRequest<{ Params: { variationId: string } }>, reply: FastifyReply) => {
      try {
        const { variationId } = request.params;

        const variation = await prisma.variation.findUnique({
          where: { id: variationId },
          include: {
            template: {
              select: {
                id: true,
                name: true,
                fingerprint: true
              }
            }
          }
        });

        if (!variation) {
          return reply.code(404).send(
            createErrorResponse('NOT_FOUND', 'Variation not found')
          );
        }

        reply.send(createSuccessResponse(variation));
      } catch (error) {
        logger.error({ error }, 'Failed to get variation');
        reply.code(500).send(
          createErrorResponse('FETCH_FAILED', 'Failed to fetch variation')
        );
      }
    }
  );

  logger.info('Generation routes registered');
}

export default registerGenerationRoutes;

