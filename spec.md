🚀 CANVA AUTOMATED TEMPLATE GENERATOR — PROJECT SPEC + TECH DESIGN

(Source: Canva Template Creator Project Outline.pdf)

1. Project Summary

You are building an AI-powered automated design system that:

Analyzes a user’s Canva template

Extracts a style fingerprint (color, composition, vibe, typography, shapes, aesthetic)

Builds a style-matched asset pool by scouring Canva’s asset library

Generates new template variations that are:

On-brand

Aesthetically aligned

Unique enough to sell separately

Renders the new designs back into Canva automatically

(Optional-don't do now just need minimal viable product for now) Bulk generates Pinterest marketing assets + uploads them

Core vision: A fully automated template factory.

2. High-level Architecture

Core modules:

Template Importer

Style Fingerprint Extractor

Asset Scouring System

Aesthetic Classifier

Asset Pool Builder

Variation Generator

Renderer (Canva API)

Database / Cache

Batch Job Queue

Simple UI (MVP)

Each module must be independent + replaceable.

3. Workflow (Step-by-Step)
Step 1 — User provides Canva template

Template JSON

PNG preview for vision analysis

Step 2 — Style Fingerprint Extraction

Claude Vision extracts:

Color palette

Typography hierarchy

Layout geometry

Graphic style (line-art, watercolor, flat, etc.)

Decorative rules

Theme/vibe

Complexity

Shape language

Output: structured JSON fingerprint.

Step 3 — Asset Scouring

Before generating variations:

Query Canva search API

Filter by icons/shapes/illustrations

Fetch thumbnails

Batch in groups of 20–50

Produce aesthetic metadata (style, vibe, colorfulness, complexity)

Store in DB

Cache to avoid reprocessing

Creates a large searchable metadata dataset.

Step 4 — Build Asset Pool

Using the fingerprint, select only style-aligned:

Icons

Shapes

Illustrations

Backgrounds

Decorative elements

Step 5 — Variation Generation

Claude generates:

New layout

Spacing

Aesthetic rules

Color variants

Canva JSON recipe

Step 6 — Rendering

Send JSON to Canva API → generate real designs → export PNG/PDF.

Step 7 — Optional Future Module

Pinterest generator:

Pins

Titles

Descriptions

Bulk upload

4. Technology Choices (Solo Dev Optimized)
Backend (TS version — recommended)

Node.js + TypeScript

Fastify or Express

Prisma ORM

BullMQ (job queue)

PostgreSQL

AI Models

Claude 3.5 Vision / Claude Code → heavy reasoning + aesthetic extraction

Gemini Flash / Groq → cheap filtering tasks

Database

SQLite for MVP

Postgres for production

Storage

Local folder for MVP

AWS S3 later

Frontend

Streamlit → quick MVP

Next.js SaaS later

5. Style Fingerprint JSON (Example)
{
  "palette": ["#E6D7C3", "#A38F78", "#FFFFFF"],
  "palette_style": "neutral minimal",
  "typography": {
    "header_font": "Playfair Display",
    "body_font": "Lato",
    "scale_ratio": 2.6
  },
  "layout": {
    "grid": "2-column balanced",
    "spacing": "moderate",
    "margin_ratio": 0.12,
    "alignment": "center"
  },
  "graphics": {
    "style": "flat pastel vector",
    "shapes": "rounded geometric",
    "texture": "subtle"
  },
  "vibe": "minimal elegant",
  "complexity": "medium"
}

6. Asset Metadata JSON
{
  "asset_id": "canva_12345",
  "thumbnail_url": "https://....",
  "native_tags": ["icon", "minimal", "business"],
  "custom_style": "flat-line minimal",
  "complexity": "low",
  "colorfulness": "neutral",
  "vibe": "clean modern",
  "shape_language": "rounded",
  "use_cases": ["planner", "presentation"]
}

7. Asset Scouring Strategy

Filters before AI:

Category = icons / shapes / illustrations

Format = SVG

Tags = ”minimal”, “flat”, “line”

Exclude photos/videos/3D assets

Batching:

20–50 thumbnails per vision request

Use Claude Vision + cheap model

Caching:

Store analyzed assets

Only process new ones

Refresh weekly/monthly

8. Variation Generator Logic

Inputs: fingerprint, asset pool, constraints, user settings
Tasks:

New composition

Adjust spacing

Maintain aesthetic

Generate color variants

Output Canva JSON recipe

Output example:

{
  "new_layout_recipe": {...},
  "asset_ids_used": [...],
  "colors_used": [...],
  "font_choices": {...}
}

9. Testing Strategy
Unit Tests

Canva API wrapper

JSON parsing

Fingerprint extraction

Integration Tests

Full pipeline: template → fingerprint → variation → render

Visual Tests

Claude Vision compares vibe & spacing.

Load Tests

20 templates × 20 variations

Track crash rate, speed, rate limits

10. MVP Timeline
Day 1

API keys

Template importer

Fingerprint extractor

Day 2

Asset scouring system

Aesthetic classifier

Asset metadata DB

Day 3

Variation generator

Renderer

Day 4 (optional)

UI

Code cleanup

Batch jobs

Total: 2–4 day MVP (with AI), 3–6 days full system.

11. Future-Proofing

Modular architecture

Easy Python → TS migration

Add Pinterest/Etsy/bundle generators

Add niche style presets

Swap AI models easily

Replace Canva with Figma or custom renderer later

12. Core Cursor Prompt

Use this inside Cursor to generate the system:

“Based on the project spec in spec.md, generate the full backend architecture, file structure, and core modules. Build each module to be modular, clean, documented, and scalable. Begin with the Template Importer, Style Fingerprint Extractor, and Asset Scouring System.”

13. Required Project Structure (TS version)
project-root/
│
├── README.md
├── package.json
├── tsconfig.json
├── .env
├── .gitignore
│
├── src/
│   ├── main.ts
│   │
│   ├── routes/
│   │   ├── template.routes.ts
│   │   ├── fingerprint.routes.ts
│   │   ├── assets.routes.ts
│   │   ├── generation.routes.ts
│   │   └── healthcheck.routes.ts
│   │
│   ├── services/
│   │   ├── canva.service.ts
│   │   ├── fingerprint.service.ts
│   │   ├── asset-scourer.service.ts
│   │   ├── asset-classifier.service.ts
│   │   ├── asset-pool.service.ts
│   │   ├── variation-generator.service.ts
│   │   ├── renderer.service.ts
│   │   └── marketing.service.ts
│   │
│   ├── utils/
│   │   ├── json-tools.ts
│   │   ├── image-tools.ts
│   │   ├── batching.ts
│   │   ├── prompts.ts
│   │   └── logger.ts
│   │
│   ├── models/
│   │   ├── fingerprint.model.ts
│   │   ├── asset.model.ts
│   │   ├── template.model.ts
│   │   ├── variation.model.ts
│   │   └── response.models.ts
│   │
│   ├── database/
│   │   ├── prisma.ts
│   │   └── asset.repo.ts
│   │
│   ├── workers/
│   │   ├── queue.ts
│   │   ├── asset-jobs.ts
│   │   └── generation-jobs.ts
│   │
│   └── config/
│       ├── settings.ts
│       └── canva.config.ts
│
└── ui/
    ├── streamlit_app.py
    └── nextjs/