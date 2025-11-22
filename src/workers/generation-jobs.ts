/**
 * Generation Jobs Processor
 * Handles background jobs for variation generation and rendering
 */

import { Job } from 'bullmq';
import { QueueRegistry, QueueName, GenerateVariationJob, RenderDesignJob } from './queue';
import { canvaService } from '../services/canva.service';
import { assetRepository } from '../database/asset.repo';
import AssetPoolService from '../services/asset-pool.service';
import VariationGeneratorService from '../services/variation-generator.service';
import RendererService from '../services/renderer.service';
import getPrismaClient from '../database/prisma';
import { VariationStatus } from '../models/variation.model';
import logger from '../utils/logger';

/**
 * Service instances with dependency injection
 */
const prisma = getPrismaClient();
const assetPoolService = new AssetPoolService(assetRepository);
const variationGeneratorService = new VariationGeneratorService(assetPoolService);
const rendererService = new RendererService(canvaService);

/**
 * Processes variation generation jobs
 * @param job - BullMQ job
 * @returns Job result
 */
async function processGenerateVariationJob(
  job: Job<GenerateVariationJob>
): Promise<any> {
  const { variationId, templateId } = job.data;

  logger.info({ jobId: job.id, variationId }, 'Processing generate variation job');

  await job.updateProgress(10);

  // Update variation status
  await prisma.variation.update({
    where: { id: variationId },
    data: { status: VariationStatus.GENERATING, jobId: job.id }
  });

  await job.updateProgress(50);

  // Get template and fingerprint
  const template = await prisma.template.findUnique({
    where: { id: templateId }
  });

  if (!template || !template.fingerprint) {
    throw new Error('Template or fingerprint not found');
  }

  // Build asset pool
  const fingerprint = template.fingerprint as any;
  const assetPool = await assetPoolService.buildPool(fingerprint);

  await job.updateProgress(70);

  // Generate recipe
  const recipe = await variationGeneratorService.createVariationRecipe(
    fingerprint,
    assetPool
  );

  // Update variation with recipe
  await prisma.variation.update({
    where: { id: variationId },
    data: { recipe: recipe as any }
  });

  await job.updateProgress(100);

  return { variationId, status: 'generated' };
}

/**
 * Processes render design jobs
 * @param job - BullMQ job
 * @returns Job result
 */
async function processRenderDesignJob(job: Job<RenderDesignJob>): Promise<any> {
  const { variationId, format } = job.data;

  logger.info({ jobId: job.id, variationId }, 'Processing render design job');

  await job.updateProgress(10);

  const result = await rendererService.renderVariation({
    variationId,
    format
  });

  await job.updateProgress(100);

  return result;
}

/**
 * Initializes the generation jobs workers
 */
export function initializeGenerationJobsWorkers(): void {
  // Variation generation worker
  const generateWorker = QueueRegistry.createWorker<GenerateVariationJob>(
    QueueName.GENERATE_VARIATION,
    processGenerateVariationJob
  );

  // Render design worker
  const renderWorker = QueueRegistry.createWorker<RenderDesignJob>(
    QueueName.RENDER_DESIGN,
    processRenderDesignJob
  );

  logger.info('Generation jobs workers initialized');
}

/**
 * Queues a variation generation job
 * @param data - Job data
 * @returns Job ID
 */
export async function queueGenerateVariationJob(
  data: GenerateVariationJob
): Promise<string> {
  const queue = QueueRegistry.getQueue<GenerateVariationJob>(
    QueueName.GENERATE_VARIATION
  );
  
  const job = await queue.add('generate-variation', data, {
    priority: 2
  });

  logger.info({ jobId: job.id, variationId: data.variationId }, 'Generate variation job queued');
  
  return job.id!;
}

/**
 * Queues a render design job
 * @param data - Job data
 * @returns Job ID
 */
export async function queueRenderDesignJob(data: RenderDesignJob): Promise<string> {
  const queue = QueueRegistry.getQueue<RenderDesignJob>(QueueName.RENDER_DESIGN);
  
  const job = await queue.add('render-design', data, {
    priority: 3
  });

  logger.info({ jobId: job.id, variationId: data.variationId }, 'Render design job queued');
  
  return job.id!;
}

export default {
  initializeGenerationJobsWorkers,
  queueGenerateVariationJob,
  queueRenderDesignJob
};

