/**
 * Fingerprint Routes
 * Endpoints for style fingerprint extraction
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import getPrismaClient from '../database/prisma';
import { fingerprintService } from '../services/fingerprint.service';
import { FingerprintExtractionRequest } from '../models/fingerprint.model';
import { TemplateStatus } from '../models/template.model';
import { createSuccessResponse, createErrorResponse } from '../models/response.models';
import logger from '../utils/logger';

const prisma = getPrismaClient();

/**
 * Request schemas
 */
interface ExtractFingerprintRequest {
  Body: {
    templateId: string;
    forceReanalysis?: boolean;
  };
}

/**
 * Registers fingerprint routes
 * @param fastify - Fastify instance
 */
export async function registerFingerprintRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * POST /fingerprint/extract
   * Extracts style fingerprint from a template
   */
  fastify.post<ExtractFingerprintRequest>(
    '/fingerprint/extract',
    async (request: FastifyRequest<ExtractFingerprintRequest>, reply: FastifyReply) => {
      try {
        const { templateId, forceReanalysis } = request.body;

        logger.info({ templateId }, 'Extracting fingerprint');

        // Get template
        const template = await prisma.template.findUnique({
          where: { id: templateId }
        });

        if (!template) {
          return reply.code(404).send(
            createErrorResponse('NOT_FOUND', 'Template not found')
          );
        }

        // Check if already analyzed
        if (template.fingerprint && !forceReanalysis) {
          return reply.send(
            createSuccessResponse({
              templateId,
              fingerprint: template.fingerprint,
              status: 'already_analyzed',
              analyzedAt: template.updatedAt
            })
          );
        }

        // Update status
        await prisma.template.update({
          where: { id: templateId },
          data: { status: TemplateStatus.ANALYZING }
        });

        // Extract fingerprint
        const extractionRequest: FingerprintExtractionRequest = {
          templateId,
          previewImageUrl: template.previewUrl || undefined,
          canvaJson: template.canvaJson as any
        };

        const result = await fingerprintService.extractFingerprint(extractionRequest);

        // Update template with fingerprint
        await prisma.template.update({
          where: { id: templateId },
          data: {
            fingerprint: result.fingerprint as any,
            status: TemplateStatus.ANALYZED
          }
        });

        logger.info({ templateId }, 'Fingerprint extracted successfully');

        reply.send(
          createSuccessResponse({
            templateId,
            fingerprint: result.fingerprint,
            status: 'analyzed',
            extractionMethod: result.extractionMethod,
            analyzedAt: new Date()
          })
        );
      } catch (error) {
        logger.error({ error }, 'Failed to extract fingerprint');

        // Update template status to failed
        if (request.body.templateId) {
          await prisma.template.update({
            where: { id: request.body.templateId },
            data: { status: TemplateStatus.FAILED }
          });
        }

        reply.code(500).send(
          createErrorResponse('EXTRACTION_FAILED', 'Failed to extract fingerprint')
        );
      }
    }
  );

  /**
   * GET /fingerprint/:templateId
   * Gets fingerprint for a template
   */
  fastify.get<{ Params: { templateId: string } }>(
    '/fingerprint/:templateId',
    async (request: FastifyRequest<{ Params: { templateId: string } }>, reply: FastifyReply) => {
      try {
        const { templateId } = request.params;

        const template = await prisma.template.findUnique({
          where: { id: templateId },
          select: {
            id: true,
            fingerprint: true,
            status: true,
            updatedAt: true
          }
        });

        if (!template) {
          return reply.code(404).send(
            createErrorResponse('NOT_FOUND', 'Template not found')
          );
        }

        if (!template.fingerprint) {
          return reply.code(404).send(
            createErrorResponse('NO_FINGERPRINT', 'Template has not been analyzed yet')
          );
        }

        reply.send(createSuccessResponse(template));
      } catch (error) {
        logger.error({ error }, 'Failed to get fingerprint');
        reply.code(500).send(
          createErrorResponse('FETCH_FAILED', 'Failed to fetch fingerprint')
        );
      }
    }
  );

  logger.info('Fingerprint routes registered');
}

export default registerFingerprintRoutes;

