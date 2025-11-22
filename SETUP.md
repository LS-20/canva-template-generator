# Setup Guide

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create a `.env` file in the root directory:

```bash
# Copy from example
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Server
NODE_ENV=development
PORT=3000

# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/canva_generator"

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Canva API (get from Canva)
CANVA_API_KEY=your_key_here
CANVA_API_BASE_URL=https://api.canva.com/v1

# AI Services
CLAUDE_API_KEY=your_anthropic_key_here
GEMINI_API_KEY=your_google_ai_key_here

# Storage
STORAGE_PATH=./storage
CACHE_ENABLED=true
```

### 3. Setup PostgreSQL

```bash
# Using Docker (recommended)
docker run --name canva-postgres \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=canva_generator \
  -p 5432:5432 \
  -d postgres:14

# Or install PostgreSQL locally and create database
createdb canva_generator
```

### 4. Setup Redis

```bash
# Using Docker (recommended)
docker run --name canva-redis \
  -p 6379:6379 \
  -d redis:7

# Or install Redis locally
brew install redis  # macOS
redis-server
```

### 5. Initialize Database

```bash
# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# (Optional) Open Prisma Studio to view data
npm run prisma:studio
```

### 6. Start the Server

```bash
# Development mode with hot reload
npm run dev

# The server will start on http://localhost:3000
```

### 7. Test the API

```bash
# Health check
curl http://localhost:3000/health

# Should return:
# {
#   "success": true,
#   "data": {
#     "status": "healthy",
#     "services": {...}
#   }
# }
```

## Verify Installation

Run these checks to ensure everything is working:

```bash
# Check TypeScript compilation
npm run build

# Check database connection
npm run prisma:studio

# Check Redis connection
redis-cli ping
# Should return: PONG
```

## Troubleshooting

### Database Connection Issues

```bash
# Check PostgreSQL is running
psql -U postgres -l

# Test connection
psql postgresql://postgres:password@localhost:5432/canva_generator
```

### Redis Connection Issues

```bash
# Check Redis is running
redis-cli ping

# Check Redis info
redis-cli info
```

### TypeScript Errors

```bash
# Clean and rebuild
rm -rf dist node_modules
npm install
npm run build
```

### Port Already in Use

```bash
# Change PORT in .env file
PORT=3001
```

## Development Workflow

### 1. Running Workers

Workers process background jobs. Enable them with:

```bash
ENABLE_WORKERS=true npm run dev
```

Or run workers separately:

```bash
npm run worker
```

### 2. Database Changes

When you modify Prisma schema:

```bash
# Create and apply migration
npm run prisma:migrate

# Regenerate Prisma client
npm run prisma:generate
```

### 3. Adding API Keys

Get API keys from:

- **Canva**: https://www.canva.com/developers/
- **Anthropic (Claude)**: https://console.anthropic.com/
- **Google AI (Gemini)**: https://ai.google.dev/

### 4. Testing Endpoints

Use the provided examples in README.md or import this Postman collection:

```bash
# Coming soon: postman_collection.json
```

## Production Deployment

### Environment Variables

Set these for production:

```env
NODE_ENV=production
PORT=3000
DATABASE_URL="postgresql://user:pass@prod-host:5432/db"
REDIS_HOST=prod-redis-host
# ... other production values
```

### Build and Run

```bash
# Build
npm run build

# Start
npm start
```

### Using Docker

```bash
# Build image
docker build -t canva-generator .

# Run container
docker run -p 3000:3000 --env-file .env canva-generator
```

### Using PM2

```bash
# Install PM2
npm install -g pm2

# Start with PM2
pm2 start dist/main.js --name canva-generator

# View logs
pm2 logs canva-generator

# Restart
pm2 restart canva-generator
```

## Next Steps

1. Configure your API keys
2. Import a test template
3. Extract its fingerprint
4. Scour assets
5. Generate variations
6. Render designs

See README.md for detailed API documentation.

