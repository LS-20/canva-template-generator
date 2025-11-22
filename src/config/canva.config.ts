/**
 * Canva API Configuration
 * Constants and configuration for Canva API integration
 */

export const CANVA_ENDPOINTS = {
  // Template endpoints
  templates: {
    import: '/templates/import',
    get: '/templates/:id',
    export: '/templates/:id/export'
  },
  
  // Asset endpoints
  assets: {
    search: '/assets/search',
    get: '/assets/:id',
    download: '/assets/:id/download'
  },
  
  // Design endpoints
  designs: {
    create: '/designs',
    get: '/designs/:id',
    update: '/designs/:id',
    render: '/designs/:id/render'
  }
} as const;

export const CANVA_ASSET_TYPES = {
  ICON: 'icon',
  SHAPE: 'shape',
  ILLUSTRATION: 'illustration',
  BACKGROUND: 'background',
  PHOTO: 'photo',
  VIDEO: 'video',
  AUDIO: 'audio',
  ELEMENT: 'element'
} as const;

export const CANVA_ASSET_FILTERS = {
  formats: {
    SVG: 'svg',
    PNG: 'png',
    JPG: 'jpg',
    PDF: 'pdf'
  },
  
  licenses: {
    FREE: 'free',
    PRO: 'pro',
    PREMIUM: 'premium'
  },
  
  categories: [
    'business',
    'education',
    'social-media',
    'marketing',
    'presentation',
    'personal'
  ]
} as const;

export const CANVA_SEARCH_PARAMS = {
  defaultPageSize: 50,
  maxPageSize: 100,
  defaultTimeout: 30000
} as const;

export const CANVA_RENDER_OPTIONS = {
  formats: ['png', 'pdf', 'jpg'] as const,
  quality: {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high'
  },
  defaultFormat: 'png',
  defaultQuality: 'high'
} as const;

/**
 * Canva API error codes
 */
export const CANVA_ERROR_CODES = {
  UNAUTHORIZED: 'CANVA_UNAUTHORIZED',
  RATE_LIMIT: 'CANVA_RATE_LIMIT',
  NOT_FOUND: 'CANVA_NOT_FOUND',
  INVALID_REQUEST: 'CANVA_INVALID_REQUEST',
  SERVER_ERROR: 'CANVA_SERVER_ERROR',
  TIMEOUT: 'CANVA_TIMEOUT'
} as const;

/**
 * Common Canva tags for filtering
 */
export const COMMON_STYLE_TAGS = {
  minimal: ['minimal', 'minimalist', 'clean', 'simple'],
  modern: ['modern', 'contemporary', 'sleek'],
  vintage: ['vintage', 'retro', 'classic'],
  playful: ['playful', 'fun', 'whimsical', 'cute'],
  elegant: ['elegant', 'sophisticated', 'luxury'],
  bold: ['bold', 'dramatic', 'striking'],
  organic: ['organic', 'natural', 'hand-drawn']
} as const;

export default {
  CANVA_ENDPOINTS,
  CANVA_ASSET_TYPES,
  CANVA_ASSET_FILTERS,
  CANVA_SEARCH_PARAMS,
  CANVA_RENDER_OPTIONS,
  CANVA_ERROR_CODES,
  COMMON_STYLE_TAGS
};

