/**
 * Asset Models
 * Defines structures for Canva assets and their metadata
 */

export interface AssetMetadata {
  assetId: string;
  type: AssetType;
  thumbnailUrl: string;
  nativeTags: string[];
  customStyle?: string;
  complexity?: ComplexityLevel;
  colorfulness?: ColorfulnessLevel;
  vibe?: string;
  shapeLanguage?: string;
  useCases?: string[];
}

export enum AssetType {
  ICON = 'icon',
  SHAPE = 'shape',
  ILLUSTRATION = 'illustration',
  BACKGROUND = 'background',
  DECORATIVE = 'decorative',
  PHOTO = 'photo'
}

export enum ComplexityLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
}

export enum ColorfulnessLevel {
  NEUTRAL = 'neutral',
  PASTEL = 'pastel',
  VIBRANT = 'vibrant',
  MONOCHROME = 'monochrome'
}

export interface AssetFilter {
  types?: AssetType[];
  tags?: string[];
  excludeTags?: string[];
  complexity?: ComplexityLevel[];
  colorfulness?: ColorfulnessLevel[];
  vibe?: string[];
  format?: string[]; // "svg", "png", etc.
  limit?: number;
  offset?: number;
}

export interface AssetPool {
  poolId: string;
  fingerprintHash: string;
  assets: AssetMetadata[];
  poolSize: number;
  createdAt: Date;
  expiresAt: Date;
}

export interface AssetScourRequest {
  query?: string;
  filters: AssetFilter;
  batchSize?: number;
  maxResults?: number;
}

export interface AssetScourResponse {
  assets: AssetMetadata[];
  totalFound: number;
  cached: number;
  newlyAnalyzed: number;
  processingTime: number;
}

export interface AssetClassificationRequest {
  assetIds: string[];
  thumbnailUrls: string[];
  useBatchProcessing?: boolean;
}

export interface AssetClassificationResult {
  assetId: string;
  metadata: AssetMetadata;
  confidence: number;
}

