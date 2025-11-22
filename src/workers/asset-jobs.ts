/**
 * Asset Jobs Processor
 * Handles background jobs for asset scouring
 */

import { Job } from 'bullmq';
import { QueueRegistry, QueueName, AssetScourJob } from './queue';
import { canvaService } from '../services/canva.service';
import { assetClassifierService } from '../services/asset-classifier.service';
import { assetRepository } from '../database/asset.repo';
import { AssetScourerService } from '../services/asset-scourer.service';
import logger from '../utils/logger';

/**
 * Asset scourer service instance with dependencies
 */
const assetScourerService = new AssetScourerService(
  canvaService,
  assetClassifierService,
  assetRepository
);

/**
 * Processes asset scouring jobs
 * @param job - BullMQ job
 * @returns Job result
 */
async function processAssetScourJob(job: Job<AssetScourJob>): Promise<any> {
  const { query, filters, batchSize } = job.data;

  logger.info({ jobId: job.id, query }, 'Processing asset scour job');

  // Update job progress
  await job.updateProgress(10);

  const result = await assetScourerService.scourAssets({
    query,
    filters,
    batchSize,
    maxResults: 100
  });

  await job.updateProgress(100);

  return result;
}

/**
 * Initializes the asset jobs worker
 */
export function initializeAssetJobsWorker(): void {
  const worker = QueueRegistry.createWorker<AssetScourJob>(
    QueueName.ASSET_SCOUR,
    processAssetScourJob
  );

  logger.info('Asset jobs worker initialized');
}

/**
 * Queues an asset scour job
 * @param data - Job data
 * @returns Job ID
 */
export async function queueAssetScourJob(data: AssetScourJob): Promise<string> {
  const queue = QueueRegistry.getQueue<AssetScourJob>(QueueName.ASSET_SCOUR);
  
  const job = await queue.add('scour-assets', data, {
    priority: 1
  });

  logger.info({ jobId: job.id }, 'Asset scour job queued');
  
  return job.id!;
}

export default {
  initializeAssetJobsWorker,
  queueAssetScourJob
};

