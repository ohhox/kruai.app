# KruAI — สรุปการพัฒนา

**ผ่าน type-check และ lint (0 errors) ทั้ง Phase 1 + Phase 2**

---

## Phase 1 — MVP (เสร็จแล้ว)

| ขั้นตอน | รายละเอียด |
|---|---|
| โครงสร้างโปรเจกต์ | Next.js 16 ใน `web/`, git init, ฟอนต์ไทย Noto Sans Thai, Clerk middleware |
| ฐานข้อมูล | SQL migration ตาราง users/schools/jobs + indexes, Supabase client + types |
| ระบบ Auth | Clerk webhook (sync user), `requireAuth()`, `checkQuota()` (lazy reset), `checkNoActiveJob()` |
| หน้า UI | Landing, แดชบอร์ด, ฟอร์มสร้างสื่อ, สถานะ job (polling), ราคา — ทั้งหมดภาษาไทย |
| API Routes | `POST /api/generate`, `GET /api/jobs/[id]`, `GET /api/jobs`, `POST /api/webhooks/clerk` |
| AI Agents | Prompt ภาษาไทย 3 ตัว (RAG, Generator, Media) + orchestration ผ่าน Claude Messages API |
| Export Pipeline | .docx (แผนการสอน), .pptx (สไลด์), .pdf (ใบงาน + แบบทดสอบ) + อัปโหลด Supabase |

## Phase 2 — Growth (เสร็จแล้ว)

| Sprint | รายละเอียด |
|---|---|
| 2.1 ฟอนต์ไทย + Infographic | Embed Noto Sans Thai ใน PDF ด้วย `@pdf-lib/fontkit`, สร้าง infographic PNG ด้วย `satori` + `@resvg/resvg-js` |
| 2.2 Stripe Payment | Checkout flow, Webhook (4 events), UpgradeButton component, DB migration เพิ่ม stripe fields |
| 2.3 Content Library | ตาราง content + indexes, API (list + download), หน้า `/library` (public, SEO), filter + pagination |
| 2.4 Template โรงเรียน | ตาราง templates, API (CRUD), หน้า `/templates` (school plan only), อัปโหลด .docx |

## สิ่งที่ต้องทำก่อน Go Live

1. **สมัคร external services** — Clerk, Supabase, Anthropic, Stripe
2. **รัน SQL migrations** — `001_initial.sql`, `002_stripe.sql`, `003_content_library.sql`, `004_templates.sql`
3. **สร้าง storage bucket** — `generated-files` (private) ใน Supabase Storage
4. **ตั้งค่า `.env.local`** — คัดลอกจาก `.env.local.example` แล้วใส่ค่าทั้งหมด
5. **สร้าง Stripe Products/Prices** — Pro (199 บาท/เดือน) + School (2,990 บาท/เดือน) แล้วเอา Price ID ใส่ env
6. **Deploy ขึ้น Vercel** — root directory = `web/`, เพิ่ม env vars
7. **LINE login (optional)** — Custom OAuth ใน Clerk (ต้อง Clerk Pro plan)

## Phase 3 — Scale (ยังไม่เริ่ม)

- Text-to-video (ถ้า validate แล้วว่าต้องการ)
- Canva API integration
- Multi-school dashboard
- Analytics สำหรับผู้บริหารโรงเรียน
