# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Repository Is

**KruAI** — SaaS for Thai teachers to generate teaching materials (lesson plans, slides, worksheets, quizzes, infographics) using AI. All UI and generated content is in Thai. The product targets Thai teachers aligned with the สพฐ. national curriculum.

## Repository Structure

- `kruai.app/` — Obsidian vault with architectural design docs (Thai)
- `web/` — Next.js 16 application (the actual codebase)

## Commands

All commands run from `web/`:

```bash
cd web
npm run dev      # Start dev server (http://localhost:3000)
npm run build    # Production build
npm run lint     # ESLint
npx tsc --noEmit # Type check
```

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript, Tailwind CSS v4) |
| Auth | Clerk v7 (`@clerk/nextjs`) — Google + LINE (Custom OAuth) |
| Database | Supabase PostgreSQL |
| File Storage | Supabase Storage (bucket: `generated-files`) |
| AI | Claude API via `@anthropic-ai/sdk` (Messages API) |
| File Generation | `docx`, `pptxgenjs`, `pdf-lib` |
| Deploy | Vercel |

## Architecture

```
Browser → Next.js (Vercel)
           ├── Clerk middleware (auth)
           ├── API routes → Claude Messages API (3 sequential agents)
           ├── Export pipeline → .docx / .pptx / .pdf generation
           └── Supabase (DB + Storage)
```

**Generation flow:** POST /api/generate → RAG Agent (curriculum lookup) → Generator Agent (lesson plan + slides JSON) → Media Agent (worksheets + quizzes JSON) → Export (file generation) → Upload to Supabase Storage

## Key File Locations

- `web/src/middleware.ts` — Clerk auth middleware (protects /dashboard, /generate, /jobs)
- `web/src/lib/auth.ts` — `requireAuth()`, `checkQuota()`, `checkNoActiveJob()`
- `web/src/lib/agents.ts` — Agent orchestration (RAG → Generator → Media → Export)
- `web/src/lib/export.ts` — File generation (.docx, .pptx, .pdf) + Supabase upload
- `web/src/lib/supabase.ts` — Supabase client + TypeScript types
- `web/src/prompts/` — Thai system/task prompts for 3 AI agents
- `web/src/app/api/` — API routes (generate, jobs, webhooks)
- `web/supabase/migrations/001_initial.sql` — Database schema

## Important Conventions

- **Clerk v7:** Uses `<Show when="signed-in">` / `<Show when="signed-out">` instead of deprecated `<SignedIn>` / `<SignedOut>` components
- **Next.js 16:** `params` in route handlers and layouts is a `Promise` — must `await params`
- **All user-facing text must be in Thai**
- **Quota system:** Free plan = 5 sets/month with lazy reset (no cron). Pro/School = unlimited
- **Rate limit:** 1 active generation job per user at a time
- **File paths in DB:** Stored as relative paths in Supabase Storage, signed URLs generated on read

## Environment Variables

See `web/.env.local.example` for required keys:
- `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_WEBHOOK_SECRET`
- `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- `ANTHROPIC_API_KEY`
