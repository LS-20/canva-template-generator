/**
 * Job Queue Setup
 * BullMQ queue configuration and initialization
 */

import { Queue, Worker, QueueEvents } from 'bullmq';
import { Redis } from 'ioredis';
import { config } from '../config/settings';
import logger from '../utils/logger';

/**
 * Redis connection configuration
 */
const redisConnection = {
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  db: config.redis.db,
  maxRetriesPerRequest: null
};

/**
 * Job queue names
 */
export enum QueueName {
  ASSET_SCOUR = 'asset-scour',
  GENERATE_VARIATION = 'generate-variation',
  RENDER_DESIGN = 'render-design'
}

/**
 * Job type definitions
 */
export interface AssetScourJob {
  query?: string;
  filters: any;
  batchSize?: number;
}

export interface GenerateVariationJob {
  templateId: string;
  variationId: string;
  fingerprintHash: string;
}

export interface RenderDesignJob {
  variationId: string;
  format?: 'png' | 'pdf' | 'jpg';
}

/**
 * Queue registry
 */
export class QueueRegistry {
  private static queues = new Map<string, Queue>();
  private static workers = new Map<string, Worker>();
  private static events = new Map<string, QueueEvents>();

  /**
   * Gets or creates a queue
   */
  static getQueue<T = any>(name: QueueName): Queue<T> {
    if (!this.queues.has(name)) {
      const queue = new Queue<T>(name, {
        connection: redisConnection,
        defaultJobOptions: {
          attempts: config.queue.maxRetries,
          backoff: {
            type: 'exponential',
            delay: config.queue.backoffDelay
          },
          removeOnComplete: {
            count: 100,
            age: 24 * 3600 // 24 hours
          },
          removeOnFail: {
            count: 500,
            age: 7 * 24 * 3600 // 7 days
          }
        }
      });

      this.queues.set(name, queue);
      logger.info({ queue: name }, 'Queue initialized');
    }

    return this.queues.get(name) as Queue<T>;
  }

  /**
   * Creates a worker for a queue
   */
  static createWorker<T = any>(
    name: QueueName,
    processor: (job: any) => Promise<any>
  ): Worker<T> {
    if (this.workers.has(name)) {
      logger.warn({ queue: name }, 'Worker already exists');
      return this.workers.get(name) as Worker<T>;
    }

    const worker = new Worker<T>(
      name,
      async (job) => {
        logger.info({ jobId: job.id, queue: name }, 'Processing job');
        
        try {
          const result = await processor(job);
          logger.info({ jobId: job.id, queue: name }, 'Job completed');
          return result;
        } catch (error) {
          logger.error({ jobId: job.id, queue: name, error }, 'Job failed');
          throw error;
        }
      },
      {
        connection: redisConnection,
        concurrency: config.queue.concurrency
      }
    );

    // Worker event handlers
    worker.on('completed', (job) => {
      logger.info({ jobId: job.id, queue: name }, 'Job completed event');
    });

    worker.on('failed', (job, err) => {
      logger.error(
        { jobId: job?.id, queue: name, error: err },
        'Job failed event'
      );
    });

    worker.on('error', (err) => {
      logger.error({ queue: name, error: err }, 'Worker error');
    });

    this.workers.set(name, worker);
    logger.info({ queue: name }, 'Worker created');

    return worker;
  }

  /**
   * Gets queue events for monitoring
   */
  static getQueueEvents(name: QueueName): QueueEvents {
    if (!this.events.has(name)) {
      const events = new QueueEvents(name, {
        connection: redisConnection
      });

      this.events.set(name, events);
      logger.info({ queue: name }, 'Queue events initialized');
    }

    return this.events.get(name) as QueueEvents;
  }

  /**
   * Gracefully closes all queues and workers
   */
  static async closeAll(): Promise<void> {
    logger.info('Closing all queues and workers');

    const closePromises: Promise<void>[] = [];

    for (const worker of this.workers.values()) {
      closePromises.push(worker.close());
    }

    for (const queue of this.queues.values()) {
      closePromises.push(queue.close());
    }

    for (const events of this.events.values()) {
      closePromises.push(events.close());
    }

    await Promise.all(closePromises);
    logger.info('All queues and workers closed');
  }

  /**
   * Checks Redis connection health
   */
  static async checkHealth(): Promise<boolean> {
    try {
      const redis = new Redis(redisConnection);
      await redis.ping();
      await redis.quit();
      return true;
    } catch (error) {
      logger.error({ error }, 'Redis health check failed');
      return false;
    }
  }
}

/**
 * Utility function to add job to queue
 */
export async function addJob<T = any>(
  queueName: QueueName,
  jobName: string,
  data: T,
  options?: any
): Promise<string> {
  const queue = QueueRegistry.getQueue(queueName);
  const job = await queue.add(jobName, data, options);
  
  logger.info(
    { jobId: job.id, queue: queueName, jobName },
    'Job added to queue'
  );
  
  return job.id!;
}

/**
 * Utility function to get job status
 */
export async function getJobStatus(
  queueName: QueueName,
  jobId: string
): Promise<any> {
  const queue = QueueRegistry.getQueue(queueName);
  const job = await queue.getJob(jobId);
  
  if (!job) {
    return null;
  }

  const state = await job.getState();
  
  return {
    id: job.id,
    name: job.name,
    data: job.data,
    state,
    progress: job.progress,
    returnvalue: job.returnvalue,
    failedReason: job.failedReason,
    attemptsMade: job.attemptsMade,
    timestamp: job.timestamp,
    processedOn: job.processedOn,
    finishedOn: job.finishedOn
  };
}

export default QueueRegistry;

