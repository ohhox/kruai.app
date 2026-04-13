# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Repository Is

**KruAI** — SaaS for Thai teachers to generate teaching materials (lesson plans, slides, worksheets, quizzes, infographics) using AI. All UI and generated content is in Thai. The product targets Thai teachers aligned with the สพฐ. national curriculum.

## Repository Structure

- `kruai.app/` — Obsidian vault with architectural design docs (Thai)
- `web/` — Next.js 16 application (the actual codebase)
- `font/` — Font source files (Sarabun)
- `supabase/migrations/` — Additional DB migrations (006+)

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

| Layer           | Technology                                                                                     |
| --------------- | ---------------------------------------------------------------------------------------------- |
| Framework       | Next.js 16 (App Router, TypeScript, Tailwind CSS v4)                                           |
| Auth            | Supabase GoTrue (PKCE flow, Google OAuth)                                                      |
| Database        | Supabase PostgreSQL (self-hosted on VPS)                                                       |
| File Storage    | Supabase Storage (bucket: `generated-files`)                                                   |
| AI              | Claude API via `@anthropic-ai/sdk` (model: `claude-sonnet-4-6`)                                |
| File Generation | `docx`, `pptxgenjs`, `pdf-lib` (font: Sarabun), `satori` + `@resvg/resvg-js` (infographic PNG) |
| Job Queue       | pg-boss (PostgreSQL-based, no Redis required)                                                  |
| Deploy          | Docker (self-hosted VPS: 151.246.242.127)                                                      |

## Architecture

```
Browser → Caddy (HTTPS) → Next.js (Docker)
           ├── Supabase GoTrue (auth via cookie sb-access-token)
           ├── API routes → Claude Messages API (3 sequential agents)
           ├── Export pipeline → .docx / .pptx / .pdf / .png generation
           └── Kong → Supabase (DB + Storage + GoTrue)
```

**Auth flow:** Google OAuth → Supabase GoTrue (PKCE) → localStorage → cookie sync (`sb-access-token`) → server reads cookie for auth

**Generation flow:** POST /api/generate → enqueue to pg-boss → Worker picks up → RAG Agent → Generator Agent → Media Agent → Export → Upload to Supabase Storage. pg-boss provides: retry (3x), timeout (15min), persistence (survives restart), stale job recovery (5min cron).

**Error tracking:** Each job step is tagged: `[rag]`, `[generator]`, `[parse_content]`, `[media]`, `[parse_media]`, `[export]`, `[upload]`. Raw AI responses are saved to DB immediately before parsing (preserves data even if parse fails).

## Key File Locations

- `web/src/proxy.ts` — Next.js 16 Proxy (Node.js runtime): auth check + general rate limiting (checks `sb-access-token` cookie, protects /dashboard, /generate, /jobs, /templates, /admin)
- `web/src/lib/auth.ts` — `requireAuth()`, `checkQuota()`, `checkNoActiveJob()` (reads cookie → verifies with GoTrue → looks up public.users)
- `web/src/lib/auth-server.ts` — `getAuthUser()` for server components
- `web/src/lib/admin-auth.ts` — `requireAdmin()` (wraps requireAuth + role check)
- `web/src/lib/supabase.ts` — Server-side Supabase client (service_role key) + TypeScript interfaces (User, Job, Content, Template)
- `web/src/lib/supabase-browser.ts` — Browser-side Supabase client (PKCE + localStorage + cookie sync)
- `web/src/lib/agents.ts` — Agent orchestration (RAG → Generator → Media → Export), raw JSON saving, step-level error tracking
- `web/src/lib/queue.ts` — pg-boss job queue (enqueue, worker, stale cron)
- `web/src/lib/alerts.ts` — Discord webhook + DB error alerting (fire-and-forget)
- `web/src/lib/export.ts` — File generation (.docx, .pptx, .pdf, .png) + Supabase Storage upload
- `web/src/lib/stripe.ts` — Stripe billing integration
- `web/src/instrumentation.ts` — Server startup: starts pg-boss worker + stale job cron
- `web/src/fonts/` — Sarabun-Regular.ttf, Sarabun-Bold.ttf (used by pdf-lib and satori)
- `web/src/prompts/` — Thai system/task prompts for 3 AI agents
- `web/src/app/api/` — API routes (generate, jobs, admin, auth)
- `web/src/app/admin/` — Admin panel (dashboard, users, jobs, content)
- `web/supabase/migrations/` — Database schema (000-005)
- `supabase/migrations/` — Additional migrations (006-010: raw_content_json, user role, admin stats RPC, system_events, jobs updated_at)

## Admin System

Admin panel at `/admin` — requires `role = 'admin'` on users table.

- **Dashboard** (`/admin`) — stats: users, jobs, content, subscribers
- **Users** (`/admin/users`) — list, search, change plan, reset quota, user detail
- **Jobs** (`/admin/jobs`) — all jobs with status filter, raw AI data viewer, file download links, retry failed jobs
- **Content** (`/admin/content`) — CRUD, upload, tier management

Admin API routes: `/api/admin/users/[id]/plan`, `/api/admin/users/[id]/reset-quota`, `/api/admin/jobs/[id]` (GET), `/api/admin/jobs/[id]/retry`, `/api/admin/content`, `/api/admin/content/[id]`, `/api/admin/test-pipeline`

## Important Conventions

- **Auth:** Supabase GoTrue with PKCE flow. Browser client uses localStorage (NOT cookies) for session. Access token synced to `sb-access-token` cookie via `onAuthStateChange` for server-side access. No Clerk.
- **Next.js 16:** `params` in route handlers and layouts is a `Promise` — must `await params`
- **All user-facing text must be in Thai**
- **Quota system:** Free plan = 5 sets/month with lazy reset (no cron). Pro/School = unlimited
- **Rate limit:** 1 active generation job per user at a time
- **File paths in DB:** Stored as relative paths in Supabase Storage. Downloads go through proxy API `/api/jobs/[id]/download?file=docx|pptx|pdfWorksheet|pdfQuiz|pngInfographic` (because Kong requires apikey header that browsers don't send)
- **AI response preservation:** Raw AI text is saved to `raw_content_json` / `raw_media_json` JSONB columns immediately after API response, before parsing. If parse fails, raw text is still preserved with `_raw_text` key.
- **Font:** Uses Sarabun (Thai font) for PDF and infographic generation. Font files at `web/src/fonts/Sarabun-*.ttf`, copied into Docker image at build time.

## Deployment

Self-hosted on VPS (151.246.242.127) with Docker Compose.

### Quick Deploy (code only)

```bash
# 1. Sync source
scp -r web/src root@151.246.242.127:/opt/kruai/web/

# 2. Sync config ที่เปลี่ยน (ถ้ามี)
scp web/tsconfig.json web/next.config.ts web/Dockerfile root@151.246.242.127:/opt/kruai/web/

# 3. Build & deploy
ssh root@151.246.242.127 "cd /opt/kruai && docker compose -f docker-compose.prod.yml build --no-cache app && docker compose -f docker-compose.prod.yml up -d --force-recreate app"

# 4. ตรวจสถานะ
ssh root@151.246.242.127 "docker logs kruai-app-1 --tail 5"
```

### Deploy with DB Migration

```bash
# 1. Sync source (เหมือนข้างบน)
scp -r web/src root@151.246.242.127:/opt/kruai/web/

# 2. Sync migration file
ssh root@151.246.242.127 "mkdir -p /opt/kruai/supabase/migrations"
scp supabase/migrations/00X_name.sql root@151.246.242.127:/opt/kruai/supabase/migrations/

# 3. Run migration (pipe เข้า container เพราะไฟล์อยู่บน host ไม่ใช่ใน container)
ssh root@151.246.242.127 "cat /opt/kruai/supabase/migrations/00X_name.sql | docker exec -i kruai-db-1 psql -U postgres -d postgres"

# 4. Reload PostgREST schema (จำเป็นเมื่อเพิ่ม column, table, หรือ RPC function)
ssh root@151.246.242.127 "docker restart kruai-rest-1 && docker exec kruai-db-1 psql -U postgres -d postgres -c \"NOTIFY pgrst, 'reload schema';\""

# 5. Build & deploy
ssh root@151.246.242.127 "cd /opt/kruai && docker compose -f docker-compose.prod.yml build --no-cache app && docker compose -f docker-compose.prod.yml up -d --force-recreate app"
```

### Gotchas

- **vitest.config.ts** และ `src/**/__tests__/` ต้อง exclude จาก `tsconfig.json` — Docker ติดตั้งเฉพาะ production deps ไม่มี vitest
- **PostgREST schema cache** — เพิ่ม column/table/RPC ต้อง restart `kruai-rest-1` + `NOTIFY pgrst` ไม่งั้นจะได้ `PGRST204` error
- **Migration files อยู่บน host** — ไม่ได้ mount เข้า DB container ต้องใช้ `cat ... | docker exec -i` แทน `-f`
- **Build-time static generation** — admin page อาจ log `RPC failed` ตอน build เป็นปกติ (ไม่มี credentials ตอน build) runtime ใช้ได้ปกติ

### Docker Services

| Container         | Service                          |
| ----------------- | -------------------------------- |
| `kruai-app-1`     | Next.js (port 3000)              |
| `kruai-db-1`      | PostgreSQL                       |
| `kruai-rest-1`    | PostgREST (API auto-gen from DB) |
| `kruai-kong-1`    | Kong API Gateway                 |
| `kruai-auth-1`    | GoTrue (auth)                    |
| `kruai-storage-1` | Supabase Storage API             |
| `kruai-caddy-1`   | Caddy (HTTPS reverse proxy)      |

### Useful Commands

```bash
# ดู logs
ssh root@151.246.242.127 "docker logs kruai-app-1 --tail 50"

# ดู container status ทั้งหมด
ssh root@151.246.242.127 "docker ps --filter name=kruai --format 'table {{.Names}}\t{{.Status}}'"

# รัน SQL ad-hoc
ssh root@151.246.242.127 "docker exec kruai-db-1 psql -U postgres -d postgres -c 'SELECT count(*) FROM users'"

# Restart เฉพาะ app (ไม่ build ใหม่)
ssh root@151.246.242.127 "docker restart kruai-app-1"
```

## Environment Variables

Required in `web/.env.local` (and Docker):

- `NEXT_PUBLIC_SUPABASE_URL` — Public Supabase URL (https://151.246.242.127.nip.io)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon JWT
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service_role JWT (bypasses RLS)
- `SUPABASE_INTERNAL_URL` — Internal Docker URL (http://kong:8000)
- `ANTHROPIC_API_KEY` — Claude API key
- `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`
- `DATABASE_URL` — Direct PostgreSQL connection for pg-boss (e.g. `postgres://postgres:password@db:5432/postgres`)
- `DISCORD_WEBHOOK_URL` — Discord webhook for error alerts (optional)

## Agent Skills

This project incorporates agent-skills — a collection of production-grade engineering skills for AI coding agents.

### Project Structure

```
skills/       → Core skills (SKILL.md per directory)
agents/       → Reusable agent personas (code-reviewer, test-engineer, security-auditor)
hooks/        → Session lifecycle hooks
.claude/commands/ → Slash commands (/spec, /plan, /build, /test, /review, /code-simplify, /ship)
references/   → Supplementary checklists (testing, performance, security, accessibility)
docs/         → Setup guides for different tools
```

### Skills by Phase

**Define:** spec-driven-development
**Plan:** planning-and-task-breakdown
**Build:** incremental-implementation, test-driven-development, context-engineering, source-driven-development, frontend-ui-engineering, api-and-interface-design
**Verify:** browser-testing-with-devtools, debugging-and-error-recovery
**Review:** code-review-and-quality, code-simplification, security-and-hardening, performance-optimization
**Ship:** git-workflow-and-versioning, ci-cd-and-automation, deprecation-and-migration, documentation-and-adrs, shipping-and-launch

### Skill Conventions

- Every skill lives in `skills/<name>/SKILL.md`
- YAML frontmatter with `name` and `description` fields
- Description starts with what the skill does (third person), followed by trigger conditions ("Use when...")
- Every skill has: Overview, When to Use, Process, Common Rationalizations, Red Flags, Verification
- References are in `references/`, not inside skill directories
- Supporting files only created when content exceeds 100 lines

### Skill Boundaries

- Always: Follow the skill-anatomy.md format for new skills
- Never: Add skills that are vague advice instead of actionable processes
- Never: Duplicate content between skills — reference other skills instead
