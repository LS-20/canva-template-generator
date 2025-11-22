/**
 * Variation Models
 * Defines structures for generated template variations
 */

import { StyleFingerprint } from './fingerprint.model';
import { AssetMetadata } from './asset.model';

export interface VariationRecipe {
  layoutRecipe: LayoutRecipe;
  assetIds: string[];
  colorScheme: string[];
  fontChoices: FontChoices;
  spacingAdjustments?: Record<string, number>;
  styleModifications?: Record<string, any>;
}

export interface LayoutRecipe {
  composition: string;
  grid?: string;
  sections: LayoutSection[];
  alignment: string;
  margins: number;
}

export interface LayoutSection {
  id: string;
  type: string; // "text", "image", "shape", "group"
  position: { x: number; y: number };
  size: { width: number; height: number };
  content?: any;
  styling?: Record<string, any>;
}

export interface FontChoices {
  header?: string;
  subheader?: string;
  body?: string;
  accent?: string;
}

export interface GenerationRequest {
  templateId: string;
  numVariations?: number;
  constraints?: GenerationConstraints;
  customFingerprint?: Partial<StyleFingerprint>;
}

export interface GenerationConstraints {
  maintainColors?: boolean;
  maintainLayout?: boolean;
  allowNewAssets?: boolean;
  complexityRange?: [string, string];
  vibePreferences?: string[];
}

export interface GenerationResponse {
  jobId: string;
  status: string;
  variationIds: string[];
  estimatedTime?: number;
}

export interface VariationData {
  id: string;
  templateId: string;
  recipe: VariationRecipe;
  canvaJson?: Record<string, any>;
  renderedUrl?: string;
  status: VariationStatus;
  jobId?: string;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum VariationStatus {
  PENDING = 'pending',
  GENERATING = 'generating',
  RENDERING = 'rendering',
  RENDERED = 'rendered',
  FAILED = 'failed'
}

export interface RenderRequest {
  variationId: string;
  format?: 'png' | 'pdf' | 'jpg';
  quality?: 'low' | 'medium' | 'high';
}

export interface RenderResponse {
  variationId: string;
  renderedUrl: string;
  format: string;
  status: string;
}

