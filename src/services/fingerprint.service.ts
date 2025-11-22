/**
 * Fingerprint Service
 * Extracts style fingerprints from templates using AI
 */

import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config/settings';
import { 
  StyleFingerprint, 
  FingerprintExtractionRequest,
  FingerprintExtractionResponse 
} from '../models/fingerprint.model';
import { getFingerprintExtractionPrompt, CLAUDE_VISION_SYSTEM_PROMPT } from '../utils/prompts';
import { safeJsonParse } from '../utils/json-tools';
import logger from '../utils/logger';

/**
 * Fingerprint Service Interface
 */
export interface IFingerprintService {
  extractFingerprint(request: FingerprintExtractionRequest): Promise<FingerprintExtractionResponse>;
  extractFromImage(imageUrl: string): Promise<StyleFingerprint>;
  extractFromJson(canvaJson: Record<string, any>): Promise<StyleFingerprint>;
}

/**
 * Fingerprint Service Implementation
 */
export class FingerprintService implements IFingerprintService {
  private claude: Anthropic;

  constructor() {
    this.claude = new Anthropic({
      apiKey: config.ai.claudeApiKey
    });

    logger.info('FingerprintService initialized');
  }

  /**
   * Extracts style fingerprint from template
   * @param request - Extraction request
   * @returns Fingerprint extraction response
   */
  async extractFingerprint(
    request: FingerprintExtractionRequest
  ): Promise<FingerprintExtractionResponse> {
    try {
      logger.info({ templateId: request.templateId }, 'Extracting fingerprint');

      let fingerprint: StyleFingerprint;
      let method = 'hybrid';

      if (request.previewImageUrl) {
        fingerprint = await this.extractFromImage(request.previewImageUrl);
        method = 'vision';
      } else if (request.canvaJson) {
        fingerprint = await this.extractFromJson(request.canvaJson);
        method = 'json_analysis';
      } else {
        throw new Error('No image URL or JSON provided for fingerprint extraction');
      }

      return {
        templateId: request.templateId,
        fingerprint,
        extractionMethod: method
      };
    } catch (error) {
      logger.error({ error, request }, 'Failed to extract fingerprint');
      throw error;
    }
  }

  /**
   * Extracts fingerprint from image using Claude Vision
   * @param imageUrl - URL to template image
   * @returns Style fingerprint
   */
  async extractFromImage(imageUrl: string): Promise<StyleFingerprint> {
    try {
      logger.info({ imageUrl }, 'Extracting fingerprint from image');

      const prompt = getFingerprintExtractionPrompt();

      const response = await this.claude.messages.create({
        model: config.ai.defaultModel,
        max_tokens: 4096,
        system: CLAUDE_VISION_SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'url',
                  url: imageUrl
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

      const fingerprint = safeJsonParse<StyleFingerprint>(content.text);
      if (!fingerprint) {
        throw new Error('Failed to parse fingerprint JSON from Claude response');
      }

      fingerprint.extractedAt = new Date();

      logger.info('Fingerprint extracted successfully from image');
      return fingerprint;
    } catch (error) {
      logger.error({ error, imageUrl }, 'Failed to extract fingerprint from image');
      throw error;
    }
  }

  /**
   * Extracts fingerprint from Canva JSON structure
   * @param canvaJson - Canva template JSON
   * @returns Style fingerprint
   */
  async extractFromJson(canvaJson: Record<string, any>): Promise<StyleFingerprint> {
    try {
      logger.info('Extracting fingerprint from JSON');

      // TODO: Implement JSON-based extraction
      // This would analyze the Canva JSON structure directly
      // Extract colors, fonts, layout properties, etc.

      throw new Error('Not implemented: extractFromJson');
    } catch (error) {
      logger.error({ error }, 'Failed to extract fingerprint from JSON');
      throw error;
    }
  }
}

// Export singleton instance
export const fingerprintService = new FingerprintService();
export default fingerprintService;

