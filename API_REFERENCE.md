# API Reference Guide

Complete reference for all available endpoints.

## Base URL

```
http://localhost:3000
```

## Authentication

Currently not implemented. Add Bearer token authentication in future iterations.

---

## Health & System

### Check System Health

```http
GET /health
```

**Response**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-01T00:00:00.000Z",
    "services": {
      "database": {
        "status": "up",
        "responseTime": 5
      },
      "redis": {
        "status": "up",
        "responseTime": 2
      }
    },
    "uptime": 3600,
    "version": "1.0.0"
  }
}
```

### Simple Ping

```http
GET /ping
```

**Response**
```json
{
  "pong": true,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

---

## Templates

### Import Template

```http
POST /templates/import
Content-Type: application/json
```

**Request Body**
```json
{
  "canvaJson": {
    "version": "1.0",
    "pages": [...]
  },
  "previewImage": "https://example.com/preview.png",
  "autoAnalyze": true
}
```

**Response** (201 Created)
```json
{
  "success": true,
  "data": {
    "templateId": "uuid-here",
    "status": "pending",
    "message": "Template imported successfully"
  }
}
```

### Get Template

```http
GET /templates/:id
```

**Response**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "My Template",
    "canvaJson": {...},
    "previewUrl": "https://...",
    "fingerprint": {...},
    "status": "analyzed",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "variations": [
      {
        "id": "uuid",
        "status": "rendered",
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### List Templates

```http
GET /templates
```

**Response**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Template 1",
      "status": "analyzed",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "_count": {
        "variations": 5
      }
    }
  ]
}
```

---

## Fingerprints

### Extract Fingerprint

```http
POST /fingerprint/extract
Content-Type: application/json
```

**Request Body**
```json
{
  "templateId": "uuid",
  "forceReanalysis": false
}
```

**Response**
```json
{
  "success": true,
  "data": {
    "templateId": "uuid",
    "fingerprint": {
      "palette": {
        "colors": ["#E6D7C3", "#A38F78", "#FFFFFF"],
        "paletteStyle": "neutral minimal",
        "dominantColor": "#E6D7C3"
      },
      "typography": {
        "headerFont": "Playfair Display",
        "bodyFont": "Lato",
        "scaleRatio": 2.6
      },
      "layout": {
        "grid": "2-column balanced",
        "spacing": "moderate",
        "alignment": "center"
      },
      "graphics": {
        "style": "flat pastel vector",
        "shapes": "rounded geometric",
        "texture": "subtle"
      },
      "vibe": "minimal elegant",
      "complexity": "medium"
    },
    "status": "analyzed",
    "extractionMethod": "vision",
    "analyzedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Get Fingerprint

```http
GET /fingerprint/:templateId
```

**Response**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "fingerprint": {...},
    "status": "analyzed",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

## Assets

### Queue Asset Scouring

```http
POST /assets/scour
Content-Type: application/json
```

**Request Body**
```json
{
  "query": "minimal icons",
  "filters": {
    "types": ["icon", "shape"],
    "tags": ["minimal", "modern"],
    "complexity": ["low", "medium"],
    "limit": 100
  },
  "batchSize": 20,
  "maxResults": 200
}
```

**Response** (202 Accepted)
```json
{
  "success": true,
  "data": {
    "jobId": "job-uuid",
    "status": "queued",
    "message": "Asset scouring job queued successfully"
  }
}
```

### Get Asset Pool

```http
GET /assets/pool?vibe=minimal&complexity=low&type=icon&limit=50
```

**Query Parameters**
- `vibe` (string): Filter by aesthetic vibe
- `complexity` (string): low | medium | high
- `type` (string): icon | shape | illustration | background
- `limit` (number): Max results (default: 50)

**Response**
```json
{
  "success": true,
  "data": {
    "assets": [
      {
        "assetId": "canva_12345",
        "type": "icon",
        "thumbnailUrl": "https://...",
        "nativeTags": ["minimal", "business"],
        "complexity": "low",
        "colorfulness": "neutral",
        "vibe": "minimal elegant",
        "shapeLanguage": "rounded"
      }
    ],
    "count": 50,
    "filters": {...}
  }
}
```

### Get Asset Metadata

```http
GET /assets/metadata/:assetId
```

**Response**
```json
{
  "success": true,
  "data": {
    "assetId": "canva_12345",
    "type": "icon",
    "thumbnailUrl": "https://...",
    "styleMetadata": {...},
    "complexity": "low",
    "vibe": "minimal elegant",
    "cached": true,
    "lastAnalyzed": "2024-01-01T00:00:00.000Z"
  }
}
```

---

## Generation

### Generate Variations

```http
POST /generate/variations
Content-Type: application/json
```

**Request Body**
```json
{
  "templateId": "uuid",
  "numVariations": 3,
  "constraints": {
    "maintainColors": true,
    "maintainLayout": false,
    "allowNewAssets": true,
    "complexityRange": ["low", "medium"],
    "vibePreferences": ["minimal", "elegant"]
  },
  "customFingerprint": {
    "vibe": "modern minimal"
  }
}
```

**Response** (202 Accepted)
```json
{
  "success": true,
  "data": {
    "jobId": "gen_1234567890",
    "status": "queued",
    "variationIds": [
      "variation-uuid-1",
      "variation-uuid-2",
      "variation-uuid-3"
    ],
    "estimatedTime": 90
  }
}
```

### Render Variation

```http
POST /generate/render
Content-Type: application/json
```

**Request Body**
```json
{
  "variationId": "uuid",
  "format": "png"
}
```

**Response** (202 Accepted)
```json
{
  "success": true,
  "data": {
    "jobId": "render-job-uuid",
    "variationId": "uuid",
    "status": "queued",
    "message": "Render job queued successfully"
  }
}
```

### Get Job Status

```http
GET /generate/status/:jobId
```

**Response**
```json
{
  "success": true,
  "data": {
    "id": "job-uuid",
    "name": "generate-variation",
    "state": "completed",
    "progress": 100,
    "returnvalue": {
      "variationId": "uuid",
      "status": "generated"
    },
    "timestamp": 1234567890,
    "processedOn": 1234567890,
    "finishedOn": 1234567890
  }
}
```

### Get Variation

```http
GET /generate/variations/:variationId
```

**Response**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "templateId": "template-uuid",
    "recipe": {
      "layoutRecipe": {...},
      "assetIds": ["asset1", "asset2"],
      "colorScheme": ["#E6D7C3", "#A38F78"],
      "fontChoices": {
        "header": "Playfair Display",
        "body": "Lato"
      }
    },
    "canvaJson": {...},
    "renderedUrl": "https://...",
    "status": "rendered",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "template": {
      "id": "uuid",
      "name": "Original Template",
      "fingerprint": {...}
    }
  }
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {}
  },
  "meta": {
    "timestamp": "2024-01-01T00:00:00.000Z",
    "requestId": "req-uuid"
  }
}
```

### Common Error Codes

- `NOT_FOUND` - Resource not found (404)
- `INVALID_INPUT` - Invalid request data (400)
- `UNAUTHORIZED` - Authentication required (401)
- `FORBIDDEN` - Insufficient permissions (403)
- `INTERNAL_ERROR` - Server error (500)
- `CANVA_RATE_LIMIT` - Rate limit exceeded
- `EXTRACTION_FAILED` - Fingerprint extraction failed
- `GENERATION_FAILED` - Variation generation failed

---

## Workflow Examples

### Complete Workflow

```bash
# 1. Import template
curl -X POST http://localhost:3000/templates/import \
  -H "Content-Type: application/json" \
  -d '{
    "canvaJson": {...},
    "previewImage": "https://...",
    "autoAnalyze": true
  }'
# Response: {"templateId": "uuid"}

# 2. Extract fingerprint (if not auto-analyzed)
curl -X POST http://localhost:3000/fingerprint/extract \
  -H "Content-Type: application/json" \
  -d '{"templateId": "uuid"}'

# 3. Scour assets
curl -X POST http://localhost:3000/assets/scour \
  -H "Content-Type: application/json" \
  -d '{
    "filters": {
      "types": ["icon", "shape"],
      "tags": ["minimal"]
    }
  }'

# 4. Generate variations
curl -X POST http://localhost:3000/generate/variations \
  -H "Content-Type: application/json" \
  -d '{
    "templateId": "uuid",
    "numVariations": 5
  }'
# Response: {"jobId": "gen_123", "variationIds": [...]}

# 5. Check job status
curl http://localhost:3000/generate/status/gen_123

# 6. Render variation
curl -X POST http://localhost:3000/generate/render \
  -H "Content-Type: application/json" \
  -d '{
    "variationId": "var-uuid",
    "format": "png"
  }'
```

---

## Rate Limits

- Canva API: 60 requests/minute (configurable)
- AI Services: 50 requests/minute (configurable)

---

## Notes

- All timestamps are in ISO 8601 format
- All IDs are UUIDs
- Async operations return 202 Accepted with job IDs
- Use job status endpoint to track progress
- Background workers must be enabled for job processing

---

**Version**: 1.0.0  
**Last Updated**: 2024

