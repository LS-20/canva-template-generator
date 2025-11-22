/**
 * Asset Pool Service
 * Builds and manages pools of style-matched assets
 */

import { createHash } from 'crypto';
import getPrismaClient from '../database/prisma';
import { IAssetRepository } from '../database/asset.repo';
import { StyleFingerprint } from '../models/fingerprint.model';
import { AssetPool, AssetMetadata, AssetFilter } from '../models/asset.model';
import { config } from '../config/settings';
import logger from '../utils/logger';

/**
 * Asset Pool Service Interface
 */
export interface IAssetPoolService {
  buildPool(fingerprint: StyleFingerprint): Promise<AssetPool>;
  getPoolByFingerprint(fingerprint: StyleFingerprint): Promise<AssetPool | null>;
  filterAssetsByFingerprint(fingerprint: StyleFingerprint, limit?: number): Promise<AssetMetadata[]>;
  refreshPool(poolId: string): Promise<AssetPool>;
}

/**
 * Asset Pool Service Implementation
 */
export class AssetPoolService implements IAssetPoolService {
  private prisma = getPrismaClient();

  constructor(private assetRepo: IAssetRepository) {
    logger.info('AssetPoolService initialized');
  }

  /**
   * Builds an asset pool matching the given fingerprint
   * @param fingerprint - Style fingerprint
   * @returns Created asset pool
   */
  async buildPool(fingerprint: StyleFingerprint): Promise<AssetPool> {
    try {
      logger.info('Building asset pool from fingerprint');

      const fingerprintHash = this.hashFingerprint(fingerprint);

      // Check if pool already exists and is fresh
      const existing = await this.getPoolByFingerprint(fingerprint);
      if (existing && new Date(existing.expiresAt) > new Date()) {
        logger.info({ poolId: existing.poolId }, 'Using existing fresh asset pool');
        return existing;
      }

      // Build filter from fingerprint
      const filter = this.fingerprintToFilter(fingerprint);

      // Get matching assets
      const assets = await this.assetRepo.findMany(filter);

      logger.info({ count: assets.length }, 'Found matching assets');

      // Calculate expiration (default: 7 days)
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + config.storage.cacheTtlHours);

      // Create or update pool
      const pool = await this.prisma.assetPool.upsert({
        where: { fingerprintHash },
        create: {
          fingerprintHash,
          fingerprint: fingerprint as any,
          assetIds: assets.map(a => a.assetId),
          poolSize: assets.length,
          expiresAt
        },
        update: {
          fingerprint: fingerprint as any,
          assetIds: assets.map(a => a.assetId),
          poolSize: assets.length,
          expiresAt
        }
      });

      return {
        poolId: pool.id,
        fingerprintHash: pool.fingerprintHash,
        assets: assets.map(this.toAssetMetadata),
        poolSize: pool.poolSize,
        createdAt: pool.createdAt,
        expiresAt: pool.expiresAt
      };
    } catch (error) {
      logger.error({ error }, 'Failed to build asset pool');
      throw error;
    }
  }

  /**
   * Gets existing pool for fingerprint
   * @param fingerprint - Style fingerprint
   * @returns Asset pool or null
   */
  async getPoolByFingerprint(fingerprint: StyleFingerprint): Promise<AssetPool | null> {
    try {
      const fingerprintHash = this.hashFingerprint(fingerprint);

      const pool = await this.prisma.assetPool.findFirst({
        where: { fingerprintHash }
      });

      if (!pool) {
        return null;
      }

      // Get asset details
      const assets = await this.assetRepo.findCachedAssets(pool.assetIds);

      return {
        poolId: pool.id,
        fingerprintHash: pool.fingerprintHash,
        assets: assets.map(this.toAssetMetadata),
        poolSize: pool.poolSize,
        createdAt: pool.createdAt,
        expiresAt: pool.expiresAt
      };
    } catch (error) {
      logger.error({ error }, 'Failed to get pool by fingerprint');
      throw error;
    }
  }

  /**
   * Filters assets by fingerprint criteria
   * @param fingerprint - Style fingerprint
   * @param limit - Maximum number of assets
   * @returns Filtered assets
   */
  async filterAssetsByFingerprint(
    fingerprint: StyleFingerprint,
    limit = 100
  ): Promise<AssetMetadata[]> {
    try {
      const filter = this.fingerprintToFilter(fingerprint);
      filter.limit = limit;

      const assets = await this.assetRepo.findMany(filter);

      return assets.map(this.toAssetMetadata);
    } catch (error) {
      logger.error({ error }, 'Failed to filter assets by fingerprint');
      throw error;
    }
  }

  /**
   * Refreshes an existing asset pool
   * @param poolId - Pool ID
   * @returns Updated pool
   */
  async refreshPool(poolId: string): Promise<AssetPool> {
    try {
      logger.info({ poolId }, 'Refreshing asset pool');

      const pool = await this.prisma.assetPool.findUnique({
        where: { id: poolId }
      });

      if (!pool) {
        throw new Error(`Pool not found: ${poolId}`);
      }

      const fingerprint = pool.fingerprint as any as StyleFingerprint;

      // Rebuild the pool
      return this.buildPool(fingerprint);
    } catch (error) {
      logger.error({ error, poolId }, 'Failed to refresh pool');
      throw error;
    }
  }

  /**
   * Converts StyleFingerprint to AssetFilter
   */
  private fingerprintToFilter(fingerprint: StyleFingerprint): AssetFilter {
    const filter: AssetFilter = {
      complexity: fingerprint.complexity ? [fingerprint.complexity as any] : undefined,
      vibe: fingerprint.vibe ? [fingerprint.vibe] : undefined
    };

    return filter;
  }

  /**
   * Creates hash of fingerprint for quick lookup
   */
  private hashFingerprint(fingerprint: StyleFingerprint): string {
    const json = JSON.stringify(fingerprint);
    return createHash('sha256').update(json).digest('hex');
  }

  /**
   * Converts database Asset to AssetMetadata
   */
  private toAssetMetadata(asset: any): AssetMetadata {
    return {
      assetId: asset.assetId,
      type: asset.type,
      thumbnailUrl: asset.thumbnailUrl,
      nativeTags: asset.nativeTags,
      complexity: asset.complexity,
      colorfulness: asset.colorfulness,
      vibe: asset.vibe,
      shapeLanguage: asset.shapeLanguage
    };
  }
}

export default AssetPoolService;

