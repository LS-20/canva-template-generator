/**
 * Batching Utilities
 * Utilities for batch processing and chunking operations
 */

/**
 * Splits array into chunks of specified size
 * @param array - Array to chunk
 * @param chunkSize - Size of each chunk
 * @returns Array of chunks
 */
export function chunkArray<T>(array: T[], chunkSize: number): T[][] {
  const chunks: T[][] = [];
  
  for (let i = 0; i < array.length; i += chunkSize) {
    chunks.push(array.slice(i, i + chunkSize));
  }
  
  return chunks;
}

/**
 * Processes items in batches with a processor function
 * @param items - Items to process
 * @param batchSize - Size of each batch
 * @param processor - Function to process each batch
 * @param options - Processing options
 * @returns Array of results
 */
export async function batchProcess<T, R>(
  items: T[],
  batchSize: number,
  processor: (batch: T[]) => Promise<R[]>,
  options?: BatchProcessOptions
): Promise<R[]> {
  const {
    concurrency = 1,
    delayMs = 0,
    onBatchComplete,
    onError
  } = options || {};

  const chunks = chunkArray(items, batchSize);
  const results: R[] = [];

  if (concurrency === 1) {
    // Sequential processing
    for (let i = 0; i < chunks.length; i++) {
      try {
        const batchResults = await processor(chunks[i]);
        results.push(...batchResults);
        
        if (onBatchComplete) {
          onBatchComplete(i + 1, chunks.length);
        }
        
        if (delayMs > 0 && i < chunks.length - 1) {
          await delay(delayMs);
        }
      } catch (error) {
        if (onError) {
          onError(error as Error, i);
        } else {
          throw error;
        }
      }
    }
  } else {
    // Concurrent processing with limit
    for (let i = 0; i < chunks.length; i += concurrency) {
      const batchGroup = chunks.slice(i, i + concurrency);
      
      try {
        const batchResults = await Promise.all(
          batchGroup.map(chunk => processor(chunk))
        );
        
        batchResults.forEach(br => results.push(...br));
        
        if (onBatchComplete) {
          onBatchComplete(
            Math.min(i + concurrency, chunks.length),
            chunks.length
          );
        }
        
        if (delayMs > 0 && i + concurrency < chunks.length) {
          await delay(delayMs);
        }
      } catch (error) {
        if (onError) {
          onError(error as Error, i);
        } else {
          throw error;
        }
      }
    }
  }

  return results;
}

/**
 * Batch process options
 */
export interface BatchProcessOptions {
  concurrency?: number;
  delayMs?: number;
  onBatchComplete?: (completed: number, total: number) => void;
  onError?: (error: Error, batchIndex: number) => void;
}

/**
 * Delays execution for specified milliseconds
 * @param ms - Milliseconds to delay
 */
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Rate limiter for function calls
 */
export class RateLimiter {
  private queue: Array<() => void> = [];
  private activeCount = 0;

  constructor(
    private maxConcurrent: number,
    private minDelay: number = 0
  ) {}

  /**
   * Executes function with rate limiting
   * @param fn - Function to execute
   * @returns Promise with function result
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    await this.waitForSlot();
    
    this.activeCount++;
    
    try {
      const result = await fn();
      return result;
    } finally {
      if (this.minDelay > 0) {
        await delay(this.minDelay);
      }
      
      this.activeCount--;
      this.processQueue();
    }
  }

  private waitForSlot(): Promise<void> {
    if (this.activeCount < this.maxConcurrent) {
      return Promise.resolve();
    }

    return new Promise(resolve => {
      this.queue.push(resolve);
    });
  }

  private processQueue(): void {
    if (this.queue.length > 0 && this.activeCount < this.maxConcurrent) {
      const resolve = this.queue.shift();
      if (resolve) resolve();
    }
  }
}

/**
 * Creates a throttled function
 * @param fn - Function to throttle
 * @param waitMs - Wait time in milliseconds
 * @returns Throttled function
 */
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  waitMs: number
): (...args: Parameters<T>) => void {
  let lastCall = 0;
  let timeout: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    const now = Date.now();
    const timeSinceLastCall = now - lastCall;

    if (timeSinceLastCall >= waitMs) {
      lastCall = now;
      fn(...args);
    } else {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => {
        lastCall = Date.now();
        fn(...args);
      }, waitMs - timeSinceLastCall);
    }
  };
}

/**
 * Retries a function with exponential backoff
 * @param fn - Function to retry
 * @param options - Retry options
 * @returns Function result
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options?: RetryOptions
): Promise<T> {
  const {
    maxAttempts = 3,
    delayMs = 1000,
    backoffMultiplier = 2,
    onRetry
  } = options || {};

  let lastError: Error;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      if (attempt === maxAttempts) {
        throw lastError;
      }

      const waitTime = delayMs * Math.pow(backoffMultiplier, attempt - 1);

      if (onRetry) {
        onRetry(attempt, maxAttempts, waitTime);
      }

      await delay(waitTime);
    }
  }

  throw lastError!;
}

export interface RetryOptions {
  maxAttempts?: number;
  delayMs?: number;
  backoffMultiplier?: number;
  onRetry?: (attempt: number, maxAttempts: number, waitTime: number) => void;
}

export default {
  chunkArray,
  batchProcess,
  delay,
  RateLimiter,
  throttle,
  retry
};

