/**
 * Prisma Client Singleton
 * Manages database connection with proper lifecycle
 */

import { PrismaClient } from '@prisma/client';
import { config } from '../config/settings';

/**
 * PrismaClient singleton instance
 */
let prisma: PrismaClient;

/**
 * Gets or creates the Prisma client instance
 * @returns PrismaClient instance
 */
export function getPrismaClient(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient({
      log: config.server.isDevelopment 
        ? ['query', 'info', 'warn', 'error'] 
        : ['warn', 'error'],
      errorFormat: 'pretty',
      datasources: {
        db: {
          url: config.database.url
        }
      }
    });
  }
  
  return prisma;
}

/**
 * Connects to the database
 * @throws Error if connection fails
 */
export async function connectDatabase(): Promise<void> {
  try {
    const client = getPrismaClient();
    await client.$connect();
    console.log('✅ Database connected successfully');
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw error;
  }
}

/**
 * Disconnects from the database
 */
export async function disconnectDatabase(): Promise<void> {
  try {
    if (prisma) {
      await prisma.$disconnect();
      console.log('✅ Database disconnected successfully');
    }
  } catch (error) {
    console.error('❌ Database disconnection error:', error);
    throw error;
  }
}

/**
 * Checks database health
 * @returns Promise<boolean> true if healthy
 */
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    const client = getPrismaClient();
    await client.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
}

// Export the client getter as default
export default getPrismaClient;

