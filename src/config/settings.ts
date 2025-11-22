/**
 * Application Settings
 * Centralized configuration from environment variables
 */

import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config();

/**
 * Validates required environment variables
 * @throws Error if required variables are missing
 */
function validateEnv(): void {
  const required = ['DATABASE_URL', 'REDIS_HOST'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

// Validate on module load
validateEnv();

export const config = {
  // Server
  server: {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    host: process.env.HOST || '0.0.0.0',
    isDevelopment: process.env.NODE_ENV === 'development',
    isProduction: process.env.NODE_ENV === 'production'
  },

  // Database
  database: {
    url: process.env.DATABASE_URL as string,
    poolSize: parseInt(process.env.DB_POOL_SIZE || '10', 10),
    timeout: parseInt(process.env.DB_TIMEOUT || '30000', 10)
  },

  // Redis
  redis: {
    host: process.env.REDIS_HOST as string,
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0', 10)
  },

  // Canva API
  canva: {
    apiKey: process.env.CANVA_API_KEY || '',
    baseUrl: process.env.CANVA_API_BASE_URL || 'https://api.canva.com/v1',
    timeout: parseInt(process.env.CANVA_TIMEOUT || '30000', 10),
    rateLimitPerMinute: parseInt(process.env.CANVA_RATE_LIMIT_PER_MINUTE || '60', 10)
  },

  // AI Services
  ai: {
    claudeApiKey: process.env.CLAUDE_API_KEY || '',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    rateLimitPerMinute: parseInt(process.env.AI_RATE_LIMIT_PER_MINUTE || '50', 10),
    defaultModel: process.env.AI_DEFAULT_MODEL || 'claude-3-5-sonnet-20241022'
  },

  // Storage
  storage: {
    path: process.env.STORAGE_PATH || path.join(process.cwd(), 'storage'),
    cacheEnabled: process.env.CACHE_ENABLED === 'true',
    cacheTtlHours: parseInt(process.env.CACHE_TTL_HOURS || '168', 10)
  },

  // Job Queue
  queue: {
    concurrency: parseInt(process.env.QUEUE_CONCURRENCY || '5', 10),
    maxRetries: parseInt(process.env.QUEUE_MAX_RETRIES || '3', 10),
    backoffDelay: parseInt(process.env.QUEUE_BACKOFF_DELAY || '5000', 10)
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    prettyPrint: process.env.LOG_PRETTY_PRINT === 'true'
  }
} as const;

export type Config = typeof config;

export default config;

