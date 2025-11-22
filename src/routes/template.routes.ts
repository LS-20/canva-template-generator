/**
 * Template Routes
 * Endpoints for template import and management
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import getPrismaClient from '../database/prisma';
import { TemplateImportRequest, TemplateStatus } from '../models/template.model';
import { createSuccessResponse, createErrorResponse } from '../models/response.models';
import logger from '../utils/logger';

const prisma = getPrismaClient();

/**
 * Request schemas
 */
interface ImportTemplateRequest {
  Body: TemplateImportRequest;
}

interface GetTemplateRequest {
  Params: {
    id: string;
  };
}

/**
 * Registers template routes
 * @param fastify - Fastify instance
 */
export async function registerTemplateRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * POST /templates/import
   * Imports a Canva template
   */
  fastify.post<ImportTemplateRequest>(
    '/templates/import',
    async (request: FastifyRequest<ImportTemplateRequest>, reply: FastifyReply) => {
      try {
        const { canvaJson, previewImage, autoAnalyze } = request.body;

        logger.info('Importing template');

        // Validate input
        if (!canvaJson) {
          return reply.code(400).send(
            createErrorResponse('INVALID_INPUT', 'canvaJson is required')
          );
        }

        // Create template record
        const template = await prisma.template.create({
          data: {
            canvaJson: canvaJson as any,
            previewUrl: previewImage,
            status: TemplateStatus.PENDING
          }
        });

        logger.info({ templateId: template.id }, 'Template imported');

        // TODO: If autoAnalyze is true, queue fingerprint extraction job

        reply.code(201).send(
          createSuccessResponse({
            templateId: template.id,
            status: template.status,
            message: 'Template imported successfully'
          })
        );
      } catch (error) {
        logger.error({ error }, 'Failed to import template');
        reply.code(500).send(
          createErrorResponse('IMPORT_FAILED', 'Failed to import template')
        );
      }
    }
  );

  /**
   * GET /templates/:id
   * Gets a template by ID
   */
  fastify.get<GetTemplateRequest>(
    '/templates/:id',
    async (request: FastifyRequest<GetTemplateRequest>, reply: FastifyReply) => {
      try {
        const { id } = request.params;

        const template = await prisma.template.findUnique({
          where: { id },
          include: {
            variations: {
              select: {
                id: true,
                status: true,
                createdAt: true
              }
            }
          }
        });

        if (!template) {
          return reply.code(404).send(
            createErrorResponse('NOT_FOUND', 'Template not found')
          );
        }

        reply.send(createSuccessResponse(template));
      } catch (error) {
        logger.error({ error }, 'Failed to get template');
        reply.code(500).send(
          createErrorResponse('FETCH_FAILED', 'Failed to fetch template')
        );
      }
    }
  );

  /**
   * GET /templates
   * Lists all templates
   */
  fastify.get(
    '/templates',
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const templates = await prisma.template.findMany({
          orderBy: { createdAt: 'desc' },
          take: 50,
          select: {
            id: true,
            name: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            _count: {
              select: { variations: true }
            }
          }
        });

        reply.send(createSuccessResponse(templates));
      } catch (error) {
        logger.error({ error }, 'Failed to list templates');
        reply.code(500).send(
          createErrorResponse('FETCH_FAILED', 'Failed to list templates')
        );
      }
    }
  );

  logger.info('Template routes registered');
}

export default registerTemplateRoutes;

