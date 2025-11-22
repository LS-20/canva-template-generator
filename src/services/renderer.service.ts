/**
 * Renderer Service
 * Renders variations back into Canva designs
 */

import { ICanvaService } from './canva.service';
import { 
  RenderRequest, 
  RenderResponse,
  VariationRecipe,
  VariationStatus 
} from '../models/variation.model';
import getPrismaClient from '../database/prisma';
import logger from '../utils/logger';

/**
 * Renderer Service Interface
 */
export interface IRendererService {
  renderVariation(request: RenderRequest): Promise<RenderResponse>;
  recipeToCanvaJson(recipe: VariationRecipe): Promise<Record<string, any>>;
}

/**
 * Renderer Service Implementation
 */
export class RendererService implements IRendererService {
  private prisma = getPrismaClient();

  constructor(private canvaService: ICanvaService) {
    logger.info('RendererService initialized');
  }

  /**
   * Renders a variation to Canva design
   * @param request - Render request
   * @returns Render response with URL
   */
  async renderVariation(request: RenderRequest): Promise<RenderResponse> {
    try {
      logger.info({ variationId: request.variationId }, 'Rendering variation');

      // Get variation
      const variation = await this.prisma.variation.findUnique({
        where: { id: request.variationId }
      });

      if (!variation) {
        throw new Error(`Variation not found: ${request.variationId}`);
      }

      // Update status
      await this.prisma.variation.update({
        where: { id: request.variationId },
        data: { status: VariationStatus.RENDERING }
      });

      // Convert recipe to Canva JSON
      const recipe = variation.recipe as any as VariationRecipe;
      const canvaJson = await this.recipeToCanvaJson(recipe);

      // Create design in Canva
      const design = await this.canvaService.createDesign(canvaJson);

      // Render to image/PDF
      const format = request.format || 'png';
      const renderedUrl = await this.canvaService.renderDesign(design.id, format);

      // Update variation with results
      await this.prisma.variation.update({
        where: { id: request.variationId },
        data: {
          canvaJson: canvaJson,
          renderedUrl,
          status: VariationStatus.RENDERED
        }
      });

      logger.info(
        { variationId: request.variationId, renderedUrl },
        'Variation rendered successfully'
      );

      return {
        variationId: request.variationId,
        renderedUrl,
        format,
        status: 'rendered'
      };
    } catch (error) {
      logger.error({ error, request }, 'Failed to render variation');

      // Update status to failed
      await this.prisma.variation.update({
        where: { id: request.variationId },
        data: {
          status: VariationStatus.FAILED,
          errorMessage: (error as Error).message
        }
      });

      throw error;
    }
  }

  /**
   * Converts variation recipe to Canva JSON format
   * @param recipe - Variation recipe
   * @returns Canva JSON structure
   */
  async recipeToCanvaJson(recipe: VariationRecipe): Promise<Record<string, any>> {
    try {
      logger.info('Converting recipe to Canva JSON');

      // TODO: Implement recipe-to-JSON conversion
      // This requires understanding Canva's JSON structure
      // and mapping our recipe format to it

      const canvaJson = {
        version: '1.0',
        layout: recipe.layoutRecipe,
        assets: recipe.assetIds,
        colors: recipe.colorScheme,
        fonts: recipe.fontChoices,
        // ... more Canva-specific properties
      };

      return canvaJson;
    } catch (error) {
      logger.error({ error }, 'Failed to convert recipe to Canva JSON');
      throw error;
    }
  }
}

export default RendererService;

