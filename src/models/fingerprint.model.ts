/**
 * Style Fingerprint Models
 * Defines the structure of extracted design fingerprints
 */

export interface ColorPalette {
  colors: string[];
  paletteStyle: string; // "neutral minimal", "vibrant modern", etc.
  dominantColor?: string;
  accentColors?: string[];
}

export interface Typography {
  headerFont?: string;
  bodyFont?: string;
  scaleRatio?: number;
  fontWeights?: string[];
  textHierarchy?: string;
}

export interface Layout {
  grid?: string; // "2-column balanced", "asymmetric", etc.
  spacing?: string; // "tight", "moderate", "spacious"
  marginRatio?: number;
  alignment?: string; // "center", "left", "asymmetric"
  composition?: string;
}

export interface Graphics {
  style: string; // "flat pastel vector", "line-art", etc.
  shapes?: string; // "rounded geometric", "organic", etc.
  texture?: string; // "subtle", "none", "heavy"
  decorativeElements?: string[];
}

export interface StyleFingerprint {
  palette: ColorPalette;
  typography: Typography;
  layout: Layout;
  graphics: Graphics;
  vibe: string; // "minimal elegant", "playful modern", etc.
  complexity: string; // "low", "medium", "high"
  theme?: string;
  extractedAt?: Date;
}

export interface FingerprintExtractionRequest {
  templateId: string;
  previewImageUrl?: string;
  canvaJson?: Record<string, any>;
}

export interface FingerprintExtractionResponse {
  templateId: string;
  fingerprint: StyleFingerprint;
  confidence?: number;
  extractionMethod: string; // "vision", "json_analysis", "hybrid"
}

