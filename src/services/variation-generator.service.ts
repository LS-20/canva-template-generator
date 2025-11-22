/**
 * Variation Generator Service
 * Generates new template variations based on fingerprints
 */

import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config/settings';
import { StyleFingerprint } from '../models/fingerprint.model';
import { 
  GenerationRequest, 
  GenerationResponse,
  VariationRecipe,
  VariationStatus 
} from '../models/variation.model';
import { AssetPool } from '../models/asset.model';
import { IAssetPoolService } from './asset-pool.service';
import { getVariationGenerationPrompt } from '../utils/prompts';
import { safeJsonParse } from '../utils/json-tools';
import getPrismaClient from '../database/prisma';
import logger from '../utils/logger';

/**
 * Variation Generator Service Interface
 */
export interface IVariationGeneratorService {
  generateVariations(request: GenerationRequest): Promise<GenerationResponse>;
  createVariationRecipe(fingerprint: StyleFingerprint, assetPool: AssetPool): Promise<VariationRecipe>;
}

/**
 * Variation Generator Service Implementation
 */
export class VariationGeneratorService implements IVariationGeneratorService {
  private prisma = getPrismaClient();
  private claude: Anthropic;

  constructor(private assetPoolService: IAssetPoolService) {
    this.claude = new Anthropic({
      apiKey: config.ai.claudeApiKey
    });

    logger.info('VariationGeneratorService initialized');
  }

  /**
   * Generates template variations
   * @param request - Generation request
   * @returns Generation response with job info
   */
  async generateVariations(request: GenerationRequest): Promise<GenerationResponse> {
    try {
      logger.info({ request }, 'Generating template variations');

      // Get the original template
      const template = await this.prisma.template.findUnique({
        where: { id: request.templateId }
      });

      if (!template) {
        throw new Error(`Template not found: ${request.templateId}`);
      }

      if (!template.fingerprint) {
        throw new Error(`Template has no fingerprint: ${request.templateId}`);
      }

      const fingerprint = template.fingerprint as any as StyleFingerprint;

      // Apply custom fingerprint modifications if provided
      const effectiveFingerprint = request.customFingerprint
        ? { ...fingerprint, ...request.customFingerprint }
        : fingerprint;

      // Build asset pool
      const assetPool = await this.assetPoolService.buildPool(effectiveFingerprint);

      // Generate variations
      const numVariations = request.numVariations || 1;
      const variationIds: string[] = [];

      for (let i = 0; i < numVariations; i++) {
        const recipe = await this.createVariationRecipe(
          effectiveFingerprint,
          assetPool
        );

        // Create variation record
        const variation = await this.prisma.variation.create({
          data: {
            templateId: request.templateId,
            recipe: recipe as any,
            status: VariationStatus.PENDING
          }
        });

        variationIds.push(variation.id);
      }

      logger.info(
        { variationIds, count: variationIds.length },
        'Variations created'
      );

      // TODO: Queue generation jobs
      const jobId = `gen_${Date.now()}`;

      return {
        jobId,
        status: 'queued',
        variationIds,
        estimatedTime: numVariations * 30 // 30 seconds per variation estimate
      };
    } catch (error) {
      logger.error({ error, request }, 'Failed to generate variations');
      throw error;
    }
  }

  /**
   * Creates a variation recipe using AI
   * @param fingerprint - Style fingerprint
   * @param assetPool - Available assets
   * @returns Variation recipe
   */
  async createVariationRecipe(
    fingerprint: StyleFingerprint,
    assetPool: AssetPool
  ): Promise<VariationRecipe> {
    try {
      logger.info('Creating variation recipe');

      const prompt = getVariationGenerationPrompt(fingerprint);

      const response = await this.claude.messages.create({
        model: config.ai.defaultModel,
        max_tokens: 4096,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      });

      const content = response.content[0];
      if (content.type !== 'text') {
        throw new Error('Unexpected response type from Claude');
      }

      const recipe = safeJsonParse<VariationRecipe>(content.text);
      if (!recipe) {
        throw new Error('Failed to parse variation recipe');
      }

      // Ensure asset IDs are from the pool
      recipe.assetIds = recipe.assetIds.filter(id =>
        assetPool.assets.some(a => a.assetId === id)
      );

      logger.info('Variation recipe created successfully');
      return recipe;
    } catch (error) {
      logger.error({ error }, 'Failed to create variation recipe');
      throw error;
    }
  }
}

export default VariationGeneratorService;

