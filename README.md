# Canva Template Generator

AI-powered automated design system that generates Canva template variations by analyzing style fingerprints and matching assets.

## 🏗️ Architecture

This project follows clean architecture principles with strict separation of concerns:

```
src/
├── config/          # Configuration and settings
├── database/        # Database layer (Prisma + Repositories)
├── models/          # TypeScript interfaces and types
├── routes/          # API route handlers
├── services/        # Business logic layer
├── utils/           # Utility functions
└── workers/         # Background job processors
```

### Key Design Principles

- **SOLID Principles**: Single responsibility, dependency injection, interface-driven
- **Repository Pattern**: Database access abstracted through repositories
- **Service Layer**: Business logic separated from routes
- **Queue-Based Processing**: Long-running tasks handled asynchronously
- **Type Safety**: Strict TypeScript with comprehensive interfaces

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18.0.0
- PostgreSQL >= 14
- Redis >= 6.0

### Installation

1. **Clone and install dependencies**

```bash
npm install
```

2. **Set up environment variables**

Copy `.env.example` to `.env` and configure:

```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/canva_generator"

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# API Keys
CANVA_API_KEY=your_canva_api_key
CLAUDE_API_KEY=your_anthropic_api_key
GEMINI_API_KEY=your_google_ai_api_key
```

3. **Initialize database**

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate
```

4. **Start the server**

```bash
# Development mode with auto-reload
npm run dev

# Production build
npm run build
npm start

# Run workers separately (optional)
ENABLE_WORKERS=true npm run dev
```

## 📡 API Endpoints

### Health Check

```
GET  /health          # System health status
GET  /ping            # Simple ping
```

### Templates

```
POST /templates/import           # Import Canva template
GET  /templates                  # List all templates
GET  /templates/:id              # Get template by ID
```

### Fingerprint

```
POST /fingerprint/extract        # Extract style fingerprint
GET  /fingerprint/:templateId    # Get fingerprint for template
```

### Assets

```
POST /assets/scour              # Queue asset scouring job
GET  /assets/pool               # Get filtered assets
GET  /assets/metadata/:assetId  # Get asset metadata
GET  /assets/stats              # Asset pool statistics
```

### Generation

```
POST /generate/variations            # Generate template variations
POST /generate/render                # Render variation to Canva
GET  /generate/status/:jobId         # Get job status
GET  /generate/variations/:id        # Get variation by ID
```

## 🔄 Workflow

1. **Import Template**
   ```bash
   POST /templates/import
   {
     "canvaJson": {...},
     "previewImage": "https://...",
     "autoAnalyze": true
   }
   ```

2. **Extract Style Fingerprint**
   ```bash
   POST /fingerprint/extract
   {
     "templateId": "uuid",
     "forceReanalysis": false
   }
   ```

3. **Scour Assets** (Background job)
   ```bash
   POST /assets/scour
   {
     "filters": {
       "types": ["icon", "shape"],
       "tags": ["minimal", "modern"]
     },
     "batchSize": 20
   }
   ```

4. **Generate Variations**
   ```bash
   POST /generate/variations
   {
     "templateId": "uuid",
     "numVariations": 5,
     "constraints": {
       "maintainColors": true,
       "allowNewAssets": true
     }
   }
   ```

5. **Render to Canva**
   ```bash
   POST /generate/render
   {
     "variationId": "uuid",
     "format": "png"
   }
   ```

## 🧩 Module Structure

### Services (Business Logic)

- **CanvaService**: Canva API integration
- **FingerprintService**: Style fingerprint extraction using Claude Vision
- **AssetScourerService**: Asset library scouring and caching
- **AssetClassifierService**: AI-powered asset aesthetic classification
- **AssetPoolService**: Style-matched asset pool management
- **VariationGeneratorService**: Template variation generation
- **RendererService**: Canva design rendering
- **MarketingService**: Pinterest integration (future)

### Workers (Background Jobs)

- **AssetJobs**: Asset scouring and classification
- **GenerationJobs**: Variation generation and rendering

### Database Models

- **Template**: Imported Canva templates with fingerprints
- **Asset**: Cached assets with aesthetic metadata
- **AssetPool**: Matched asset sets for fingerprints
- **Variation**: Generated template variations
- **Job**: Background job tracking

## 🛠️ Development

### Code Structure

- **Routes**: Thin handlers, delegate to services
- **Services**: Business logic, injected dependencies
- **Repositories**: Database access abstraction
- **Models**: TypeScript interfaces, no logic
- **Utils**: Pure functions, no side effects

### Adding a New Feature

1. Define models/interfaces in `src/models/`
2. Create service with interface in `src/services/`
3. Add repository methods if needed in `src/database/`
4. Create route handlers in `src/routes/`
5. Register routes in `src/main.ts`

### Running Tests

```bash
npm test
```

### Database Management

```bash
# Create new migration
npm run prisma:migrate

# Open Prisma Studio
npm run prisma:studio

# Reset database (development only)
npx prisma migrate reset
```

### Code Quality

```bash
# Lint code
npm run lint

# Format code
npm run format
```

## 📊 Monitoring

### Health Check Response

```json
{
  "status": "healthy",
  "services": {
    "database": { "status": "up", "responseTime": 5 },
    "redis": { "status": "up", "responseTime": 2 }
  },
  "uptime": 3600,
  "version": "1.0.0"
}
```

### Job Status

```bash
GET /generate/status/:jobId
```

Returns job state, progress, and results.

## 🔐 Security

- API keys loaded from environment
- Request validation with Zod schemas
- Helmet.js security headers
- Rate limiting on external APIs
- No sensitive data in logs

## 📝 TODO / Future Enhancements

- [ ] Implement actual Canva API integration
- [ ] Add request validation with Zod
- [ ] Implement caching layer (Redis)
- [ ] Add comprehensive unit tests
- [ ] Add integration tests
- [ ] Implement Pinterest marketing module
- [ ] Add Figma integration
- [ ] Add user authentication
- [ ] Add API rate limiting
- [ ] Add metrics and observability
- [ ] Add Docker configuration
- [ ] Add CI/CD pipeline

## 🤝 Contributing

This is a modular system designed for easy extension:

1. Follow existing patterns
2. Use dependency injection
3. Write interfaces before implementations
4. Keep functions pure where possible
5. Document with JSDoc

## 📄 License

MIT

---

**Built with:**
- Node.js + TypeScript
- Fastify
- Prisma ORM
- BullMQ
- Claude AI
- Gemini AI
