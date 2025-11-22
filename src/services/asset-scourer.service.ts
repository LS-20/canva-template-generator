/**
 * Asset Scourer Service
 * Scours Canva's asset library and builds searchable dataset
 */

import { ICanvaService } from './canva.service';
import { IAssetClassifierService } from './asset-classifier.service';
import { IAssetRepository } from '../database/asset.repo';
import { 
  AssetScourRequest, 
  AssetScourResponse, 
  AssetMetadata,
  AssetFilter 
} from '../models/asset.model';
import { batchProcess } from '../utils/batching';
import logger from '../utils/logger';

/**
 * Asset Scourer Service Interface
 */
export interface IAssetScourerService {
  scourAssets(request: AssetScourRequest): Promise<AssetScourResponse>;
  refreshAssetCache(filters?: AssetFilter): Promise<number>;
}

/**
 * Asset Scourer Service Implementation
 */
export class AssetScourerService implements IAssetScourerService {
  constructor(
    private canvaService: ICanvaService,
    private classifierService: IAssetClassifierService,
    private assetRepo: IAssetRepository
  ) {
    logger.info('AssetScourerService initialized');
  }

  /**
   * Scours Canva asset library for matching assets
   * @param request - Scour request with filters
   * @returns Scour response with assets
   */
  async scourAssets(request: AssetScourRequest): Promise<AssetScourResponse> {
    const startTime = Date.now();

    try {
      logger.info({ request }, 'Starting asset scouring');

      // Step 1: Search Canva API
      const query = request.query || this.buildSearchQuery(request.filters);
      const rawAssets = await this.canvaService.searchAssets(query, request.filters);

      logger.info({ count: rawAssets.length }, 'Retrieved raw assets from Canva');

      // Step 2: Check cache for existing assets
      const assetIds = rawAssets.map((a: any) => a.id);
      const cachedAssets = await this.assetRepo.findCachedAssets(assetIds);
      const cachedIds = new Set(cachedAssets.map(a => a.assetId));

      logger.info({ cached: cachedAssets.length }, 'Found cached assets');

      // Step 3: Identify new assets that need classification
      const newAssets = rawAssets.filter((a: any) => !cachedIds.has(a.id));

      let newlyAnalyzed = 0;
      if (newAssets.length > 0) {
        // Step 4: Batch classify new assets
        const batchSize = request.batchSize || 20;
        
        await batchProcess(
          newAssets,
          batchSize,
          async (batch) => {
            const classified = await this.classifierService.classifyBatch({
              assetIds: batch.map((a: any) => a.id),
              thumbnailUrls: batch.map((a: any) => a.thumbnailUrl),
              useBatchProcessing: true
            });

            // Store in database
            const metadata = classified.map(c => c.metadata);
            await this.assetRepo.bulkUpsert(metadata);
            
            newlyAnalyzed += classified.length;
            return classified;
          },
          {
            concurrency: 1,
            delayMs: 1000,
            onBatchComplete: (completed, total) => {
              logger.info({ completed, total }, 'Batch classification progress');
            }
          }
        );
      }

      // Step 5: Retrieve all assets (cached + newly analyzed)
      const allAssets = await this.assetRepo.findMany({
        ...request.filters,
        limit: request.maxResults
      });

      const processingTime = Date.now() - startTime;

      logger.info(
        { 
          total: allAssets.length, 
          cached: cachedAssets.length, 
          new: newlyAnalyzed,
          processingTime 
        },
        'Asset scouring completed'
      );

      return {
        assets: allAssets.map(this.toAssetMetadata),
        totalFound: allAssets.length,
        cached: cachedAssets.length,
        newlyAnalyzed,
        processingTime
      };
    } catch (error) {
      logger.error({ error, request }, 'Failed to scour assets');
      throw error;
    }
  }

  /**
   * Refreshes asset cache by re-analyzing assets
   * @param filters - Optional filters for assets to refresh
   * @returns Number of assets refreshed
   */
  async refreshAssetCache(filters?: AssetFilter): Promise<number> {
    try {
      logger.info({ filters }, 'Refreshing asset cache');

      // TODO: Implement cache refresh logic
      // 1. Find assets matching filters
      // 2. Re-classify them
      // 3. Update in database

      throw new Error('Not implemented: refreshAssetCache');
    } catch (error) {
      logger.error({ error }, 'Failed to refresh asset cache');
      throw error;
    }
  }

  /**
   * Builds search query from filters
   */
  private buildSearchQuery(filters: AssetFilter): string {
    const parts: string[] = [];

    if (filters.types) {
      parts.push(...filters.types);
    }

    if (filters.tags) {
      parts.push(...filters.tags);
    }

    return parts.join(' ') || 'icon shape illustration';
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

// Note: Service instances should be created with dependency injection
export default AssetScourerService;

