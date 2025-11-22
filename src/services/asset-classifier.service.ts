/**
 * Asset Classifier Service
 * Classifies assets aesthetically using AI
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config/settings';
import { 
  AssetClassificationRequest, 
  AssetClassificationResult,
  AssetMetadata,
  AssetType 
} from '../models/asset.model';
import { getAssetClassificationPrompt, GEMINI_FLASH_SYSTEM_PROMPT } from '../utils/prompts';
import { safeJsonParse } from '../utils/json-tools';
import { urlToBase64 } from '../utils/image-tools';
import logger from '../utils/logger';

/**
 * Asset Classifier Service Interface
 */
export interface IAssetClassifierService {
  classifyBatch(request: AssetClassificationRequest): Promise<AssetClassificationResult[]>;
  classifySingle(assetId: string, thumbnailUrl: string): Promise<AssetClassificationResult>;
}

/**
 * Asset Classifier Service Implementation
 */
export class AssetClassifierService implements IAssetClassifierService {
  private gemini: GoogleGenerativeAI;
  private claude: Anthropic;

  constructor() {
    this.gemini = new GoogleGenerativeAI(config.ai.geminiApiKey);
    this.claude = new Anthropic({
      apiKey: config.ai.claudeApiKey
    });

    logger.info('AssetClassifierService initialized');
  }

  /**
   * Classifies a batch of assets
   * @param request - Classification request
   * @returns Array of classification results
   */
  async classifyBatch(
    request: AssetClassificationRequest
  ): Promise<AssetClassificationResult[]> {
    try {
      logger.info(
        { count: request.assetIds.length }, 
        'Classifying asset batch'
      );

      if (request.useBatchProcessing && request.assetIds.length > 1) {
        return this.classifyWithGemini(request);
      } else {
        // Fallback to individual classification
        const results: AssetClassificationResult[] = [];
        
        for (let i = 0; i < request.assetIds.length; i++) {
          const result = await this.classifySingle(
            request.assetIds[i],
            request.thumbnailUrls[i]
          );
          results.push(result);
        }
        
        return results;
      }
    } catch (error) {
      logger.error({ error, request }, 'Failed to classify batch');
      throw error;
    }
  }

  /**
   * Classifies a single asset
   * @param assetId - Asset ID
   * @param thumbnailUrl - Thumbnail URL
   * @returns Classification result
   */
  async classifySingle(
    assetId: string, 
    thumbnailUrl: string
  ): Promise<AssetClassificationResult> {
    try {
      logger.info({ assetId }, 'Classifying single asset');

      const prompt = getAssetClassificationPrompt(1);

      // Use Claude Vision for detailed analysis
      const imageBase64 = await urlToBase64(thumbnailUrl);

      const response = await this.claude.messages.create({
        model: config.ai.defaultModel,
        max_tokens: 2048,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: 'image/png',
                  data: imageBase64.split(',')[1]
                }
              },
              {
                type: 'text',
                text: prompt
              }
            ]
          }
        ]
      });

      const content = response.content[0];
      if (content.type !== 'text') {
        throw new Error('Unexpected response type from Claude');
      }

      const parsed = safeJsonParse<AssetMetadata[]>(content.text);
      if (!parsed || parsed.length === 0) {
        throw new Error('Failed to parse classification result');
      }

      const metadata = parsed[0];
      metadata.assetId = assetId;
      metadata.thumbnailUrl = thumbnailUrl;

      return {
        assetId,
        metadata,
        confidence: 0.9
      };
    } catch (error) {
      logger.error({ error, assetId }, 'Failed to classify single asset');
      throw error;
    }
  }

  /**
   * Classifies batch using Gemini (cheaper for batch operations)
   */
  private async classifyWithGemini(
    request: AssetClassificationRequest
  ): Promise<AssetClassificationResult[]> {
    try {
      logger.info('Using Gemini for batch classification');

      const model = this.gemini.getGenerativeModel({ 
        model: 'gemini-1.5-flash' 
      });

      const prompt = getAssetClassificationPrompt(request.assetIds.length);

      // TODO: Implement Gemini batch image analysis
      // Note: This requires building a multi-image prompt
      
      throw new Error('Not implemented: classifyWithGemini');
    } catch (error) {
      logger.error({ error }, 'Failed to classify with Gemini');
      throw error;
    }
  }
}

// Export singleton instance
export const assetClassifierService = new AssetClassifierService();
export default assetClassifierService;

