/**
 * AI Prompt Templates
 * Structured prompts for Claude and Gemini
 */

import { StyleFingerprint } from '../models/fingerprint.model';

/**
 * Generates prompt for extracting style fingerprint from template image
 * @param context - Additional context about the template
 * @returns Structured prompt string
 */
export function getFingerprintExtractionPrompt(context?: string): string {
  return `You are an expert design analyst. Analyze this Canva template design and extract a comprehensive style fingerprint.

Please analyze and provide a JSON response with the following structure:

{
  "palette": {
    "colors": ["#hex1", "#hex2", ...],
    "paletteStyle": "description of color scheme (e.g., 'neutral minimal', 'vibrant modern')",
    "dominantColor": "#hex",
    "accentColors": ["#hex1", "#hex2"]
  },
  "typography": {
    "headerFont": "font name or description",
    "bodyFont": "font name or description",
    "scaleRatio": 2.5,
    "textHierarchy": "description of text hierarchy"
  },
  "layout": {
    "grid": "description (e.g., '2-column balanced', 'asymmetric')",
    "spacing": "tight | moderate | spacious",
    "marginRatio": 0.12,
    "alignment": "center | left | right | asymmetric",
    "composition": "description of overall composition"
  },
  "graphics": {
    "style": "description (e.g., 'flat pastel vector', 'line-art', 'watercolor')",
    "shapes": "description of shape language",
    "texture": "subtle | none | heavy",
    "decorativeElements": ["element1", "element2"]
  },
  "vibe": "overall aesthetic description (e.g., 'minimal elegant', 'playful modern')",
  "complexity": "low | medium | high",
  "theme": "overall theme or purpose"
}

${context ? `Additional context: ${context}` : ''}

Respond ONLY with the JSON object, no additional text.`;
}

/**
 * Generates prompt for classifying asset aesthetics
 * @param assetCount - Number of assets being classified
 * @returns Structured prompt string
 */
export function getAssetClassificationPrompt(assetCount: number): string {
  return `You are analyzing ${assetCount} design assets from Canva. For each asset, extract aesthetic metadata.

For each asset, provide a JSON object:

{
  "assetId": "original_id",
  "customStyle": "style description (e.g., 'flat-line minimal', 'organic hand-drawn')",
  "complexity": "low | medium | high",
  "colorfulness": "neutral | pastel | vibrant | monochrome",
  "vibe": "aesthetic description (e.g., 'clean modern', 'playful whimsical')",
  "shapeLanguage": "shape description (e.g., 'rounded', 'geometric', 'organic')",
  "useCases": ["use case 1", "use case 2"]
}

Return an array of these objects. Be consistent with terminology across all assets.
Respond ONLY with the JSON array, no additional text.`;
}

/**
 * Generates prompt for creating variation recipes
 * @param fingerprint - Style fingerprint to match
 * @param constraints - Generation constraints
 * @returns Structured prompt string
 */
export function getVariationGenerationPrompt(
  fingerprint: StyleFingerprint,
  constraints?: Record<string, any>
): string {
  const constraintsText = constraints
    ? `\n\nConstraints:\n${JSON.stringify(constraints, null, 2)}`
    : '';

  return `You are a creative design system. Generate a NEW template variation that matches this style fingerprint:

${JSON.stringify(fingerprint, null, 2)}

Create a variation recipe with:

{
  "layoutRecipe": {
    "composition": "description of new composition",
    "grid": "grid structure",
    "sections": [
      {
        "id": "section_1",
        "type": "text | image | shape | group",
        "position": {"x": 0, "y": 0},
        "size": {"width": 100, "height": 100},
        "content": "content description",
        "styling": {}
      }
    ],
    "alignment": "alignment type",
    "margins": 12
  },
  "assetIds": ["list of asset IDs to use"],
  "colorScheme": ["#hex1", "#hex2", "#hex3"],
  "fontChoices": {
    "header": "font name",
    "body": "font name"
  },
  "spacingAdjustments": {},
  "styleModifications": {}
}

The variation should:
- Maintain the aesthetic and vibe
- Use a fresh composition
- Be different enough to sell separately
- Stay true to the style fingerprint
${constraintsText}

Respond ONLY with the JSON object, no additional text.`;
}

/**
 * Generates prompt for matching assets to fingerprint
 * @param fingerprint - Style fingerprint
 * @param availableAssets - Available asset IDs
 * @returns Structured prompt string
 */
export function getAssetMatchingPrompt(
  fingerprint: StyleFingerprint,
  availableAssets: string[]
): string {
  return `You are selecting design assets to match this style fingerprint:

${JSON.stringify(fingerprint, null, 2)}

Available asset IDs: ${availableAssets.join(', ')}

Select the assets that best match this aesthetic. Return a JSON object:

{
  "selectedAssets": ["asset_id_1", "asset_id_2", ...],
  "reasoning": "brief explanation of choices"
}

Prioritize:
- Visual consistency with the style
- Appropriate complexity level
- Compatible vibe and aesthetic
- Color harmony

Respond ONLY with the JSON object, no additional text.`;
}

/**
 * System prompt for Claude Vision analysis
 */
export const CLAUDE_VISION_SYSTEM_PROMPT = `You are an expert design analyst with deep knowledge of:
- Color theory and palettes
- Typography and hierarchy
- Layout and composition
- Graphic design styles
- Aesthetic classification
- Design trends

Analyze designs precisely and extract structured data in JSON format.
Be consistent with terminology and classifications.`;

/**
 * System prompt for Gemini Flash tasks
 */
export const GEMINI_FLASH_SYSTEM_PROMPT = `You are a design classification assistant.
Analyze assets quickly and extract metadata consistently.
Always respond with valid JSON only.`;

export default {
  getFingerprintExtractionPrompt,
  getAssetClassificationPrompt,
  getVariationGenerationPrompt,
  getAssetMatchingPrompt,
  CLAUDE_VISION_SYSTEM_PROMPT,
  GEMINI_FLASH_SYSTEM_PROMPT
};

