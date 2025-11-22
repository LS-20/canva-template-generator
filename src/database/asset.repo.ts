/**
 * Asset Repository
 * Database access layer for assets with caching logic
 */

import { Asset, Prisma } from '@prisma/client';
import getPrismaClient from './prisma';
import { AssetMetadata, AssetFilter, AssetType } from '../models/asset.model';

/**
 * Repository interface for asset operations
 */
export interface IAssetRepository {
  create(data: AssetMetadata): Promise<Asset>;
  findById(id: string): Promise<Asset | null>;
  findByAssetId(assetId: string): Promise<Asset | null>;
  findMany(filter: AssetFilter): Promise<Asset[]>;
  update(id: string, data: Partial<AssetMetadata>): Promise<Asset>;
  delete(id: string): Promise<void>;
  findCachedAssets(assetIds: string[]): Promise<Asset[]>;
  bulkUpsert(assets: AssetMetadata[]): Promise<number>;
  getAssetsByVibe(vibe: string, limit?: number): Promise<Asset[]>;
  getAssetsByComplexity(complexity: string, limit?: number): Promise<Asset[]>;
  cleanupStaleCache(olderThanDays: number): Promise<number>;
}

/**
 * Asset Repository Implementation
 */
export class AssetRepository implements IAssetRepository {
  private prisma = getPrismaClient();

  /**
   * Creates a new asset record
   */
  async create(data: AssetMetadata): Promise<Asset> {
    return this.prisma.asset.create({
      data: {
        assetId: data.assetId,
        type: data.type,
        thumbnailUrl: data.thumbnailUrl,
        nativeTags: data.nativeTags,
        styleMetadata: data as any,
        complexity: data.complexity,
        colorfulness: data.colorfulness,
        vibe: data.vibe,
        shapeLanguage: data.shapeLanguage,
        cached: true,
        lastAnalyzed: new Date()
      }
    });
  }

  /**
   * Finds asset by internal ID
   */
  async findById(id: string): Promise<Asset | null> {
    return this.prisma.asset.findUnique({
      where: { id }
    });
  }

  /**
   * Finds asset by Canva asset ID
   */
  async findByAssetId(assetId: string): Promise<Asset | null> {
    return this.prisma.asset.findUnique({
      where: { assetId }
    });
  }

  /**
   * Finds multiple assets with filtering
   */
  async findMany(filter: AssetFilter): Promise<Asset[]> {
    const where: Prisma.AssetWhereInput = {};

    if (filter.types && filter.types.length > 0) {
      where.type = { in: filter.types };
    }

    if (filter.complexity && filter.complexity.length > 0) {
      where.complexity = { in: filter.complexity };
    }

    if (filter.colorfulness && filter.colorfulness.length > 0) {
      where.colorfulness = { in: filter.colorfulness };
    }

    if (filter.vibe && filter.vibe.length > 0) {
      where.vibe = { in: filter.vibe };
    }

    return this.prisma.asset.findMany({
      where,
      take: filter.limit || 50,
      skip: filter.offset || 0,
      orderBy: { lastAnalyzed: 'desc' }
    });
  }

  /**
   * Updates an asset record
   */
  async update(id: string, data: Partial<AssetMetadata>): Promise<Asset> {
    return this.prisma.asset.update({
      where: { id },
      data: {
        ...(data.thumbnailUrl && { thumbnailUrl: data.thumbnailUrl }),
        ...(data.nativeTags && { nativeTags: data.nativeTags }),
        ...(data.complexity && { complexity: data.complexity }),
        ...(data.colorfulness && { colorfulness: data.colorfulness }),
        ...(data.vibe && { vibe: data.vibe }),
        ...(data.shapeLanguage && { shapeLanguage: data.shapeLanguage }),
        styleMetadata: data as any,
        lastAnalyzed: new Date()
      }
    });
  }

  /**
   * Deletes an asset record
   */
  async delete(id: string): Promise<void> {
    await this.prisma.asset.delete({
      where: { id }
    });
  }

  /**
   * Finds cached assets by their Canva asset IDs
   */
  async findCachedAssets(assetIds: string[]): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: {
        assetId: { in: assetIds },
        cached: true
      }
    });
  }

  /**
   * Bulk upsert assets (create or update)
   */
  async bulkUpsert(assets: AssetMetadata[]): Promise<number> {
    let count = 0;
    
    for (const asset of assets) {
      await this.prisma.asset.upsert({
        where: { assetId: asset.assetId },
        update: {
          thumbnailUrl: asset.thumbnailUrl,
          nativeTags: asset.nativeTags,
          styleMetadata: asset as any,
          complexity: asset.complexity,
          colorfulness: asset.colorfulness,
          vibe: asset.vibe,
          shapeLanguage: asset.shapeLanguage,
          lastAnalyzed: new Date()
        },
        create: {
          assetId: asset.assetId,
          type: asset.type,
          thumbnailUrl: asset.thumbnailUrl,
          nativeTags: asset.nativeTags,
          styleMetadata: asset as any,
          complexity: asset.complexity,
          colorfulness: asset.colorfulness,
          vibe: asset.vibe,
          shapeLanguage: asset.shapeLanguage,
          cached: true,
          lastAnalyzed: new Date()
        }
      });
      count++;
    }
    
    return count;
  }

  /**
   * Gets assets by vibe/aesthetic
   */
  async getAssetsByVibe(vibe: string, limit = 50): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: { vibe },
      take: limit,
      orderBy: { lastAnalyzed: 'desc' }
    });
  }

  /**
   * Gets assets by complexity level
   */
  async getAssetsByComplexity(complexity: string, limit = 50): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: { complexity },
      take: limit,
      orderBy: { lastAnalyzed: 'desc' }
    });
  }

  /**
   * Cleans up stale cached assets
   */
  async cleanupStaleCache(olderThanDays: number): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const result = await this.prisma.asset.deleteMany({
      where: {
        lastAnalyzed: { lt: cutoffDate }
      }
    });

    return result.count;
  }
}

// Export singleton instance
export const assetRepository = new AssetRepository();
export default assetRepository;

