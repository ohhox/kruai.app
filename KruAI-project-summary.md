# KruAI — Project Summary

## ไอเดียหลัก

SaaS สำหรับครูไทย ช่วยสร้างสื่อการสอนและแผนการสอนอัตโนมัติด้วย AI ภายใน 3-5 นาที

**จุดแข็ง:** Deep localization สำหรับครูไทย — ภาษาไทย + หลักสูตรแกนกลาง สพฐ. + format เอกสารมาตรฐานโรงเรียน ครบในที่เดียว

---

## 2 Module หลัก

### 1. AI Generator
ครูกรอก **วิชา + ระดับชั้น + หน่วยการเรียนรู้** แล้วได้ครบเซ็ตภายใน 3-5 นาที:

- แผนการสอน (`.docx`) ตาม format โรงเรียน
- สไลด์ PowerPoint (`.pptx`)
- ใบงาน + แบบฝึกหัด (`.pdf`)
- แบบทดสอบ + เฉลย (`.pdf`)
- Infographic สรุปเนื้อหา (HTML → PNG via puppeteer)

ต้อง login ทุกคน (Free มีโควต้า, Pro ไม่จำกัด)

### 2. Content Library
คลังสื่อสำเร็จรูปที่ครูเอาไปใช้ได้เลย

- **ฟรี ไม่ต้อง login** — ใบงาน, สไลด์บางชุด (ดึง SEO traffic)
- **Pro ต้อง login** — แบบทดสอบครบชุด, สื่อ premium
- **แหล่ง content** — AI-generated + CK-12 + ครูอัปโหลด (Phase 2)
- **Filter** — วิชา / ระดับชั้น / ประเภทสื่อ / ฟรี-Pro

---

## Tech Stack

| Layer | Tool | หมายเหตุ |
|---|---|---|
| Frontend/Backend | Next.js (Full-stack, App Router) | |
| Auth | Clerk | Google login, session, plan |
| Database | Supabase PostgreSQL | users, jobs, content |
| File Storage | Supabase Storage | .docx, .pptx, .pdf |
| Vector Store | Supabase pgvector | หลักสูตร embeddings |
| AI Agent | Claude Managed Agents | Generator, Media, RAG |
| Payment | Stripe | Subscription billing |
| Email | Resend | แจ้งเตือน, welcome |
| Deploy | Vercel | |

---

## System Architecture

```
Client (browser)
        ↓
Next.js app on Vercel
  - Pages / UI (App Router, RSC)
  - API routes (Auth, jobs, files)
  - Auth (Clerk)
        ↓
Claude Managed Agents
  - Generator agent  → แผนการสอน, สไลด์
  - Media agent      → ใบงาน, แบบทดสอบ
  - RAG agent        → ค้นหลักสูตร, CK-12
        ↓
Supabase
  - PostgreSQL
  - File Storage
  - Vector Store
        ↓
External Services
  - Stripe (billing)
  - Resend (email)
  - CK-12 / Unsplash / Pexels (content)
```

---

## Request Flow เมื่อครูกด "สร้าง"

```
1. ครูกรอก input (วิชา, ระดับชั้น, หน่วยการเรียนรู้)
2. API route → check auth, check quota, queue job
3. สร้าง Managed Agent session
4. Agents ทำงาน parallel:
   - RAG agent    → ค้นตัวชี้วัดจากหลักสูตรแกนกลาง
   - Generator    → สร้าง content JSON
   - Export agent → สร้างไฟล์ใน cloud container
5. Upload ไฟล์ขึ้น Supabase Storage
6. แจ้งครู + download link
```

---

## Export Agent — วิธีสร้างไฟล์

รันใน Linux cloud container ของ Anthropic จริงๆ:

```
รับ JSON content
→ write: generate.mjs
→ bash: npm install docx pptx-js pdf-lib
→ bash: node generate.mjs (parallel)
   - สร้าง .docx
   - สร้าง .pptx
   - สร้าง .pdf
→ read binary → base64
→ upload Supabase Storage
→ คืน download URL
```

---

## รูปภาพและวิดีโอในสื่อ

| ประเภท | วิธี | Phase |
|---|---|---|
| ภาพประกอบ | Unsplash / Pexels API (CC0) | Phase 1 |
| Infographic | HTML → PNG via puppeteer | Phase 1 |
| Animated slides | PowerPoint animation | Phase 2 |
| Text-to-Video | รอ validate demand ก่อน | Phase 3 |

---

## Pricing Model

| Plan | ราคา | สิ่งที่ได้ |
|---|---|---|
| Free | ฟรี | 5 ชุด/เดือน |
| ครู Pro | 199 บาท/เดือน | ไม่จำกัด ทุก output |
| โรงเรียน | 2,990 บาท/เดือน | ครูทั้งโรงเรียน + custom template |

---

## Roadmap

### Phase 1 — MVP (4 สัปดาห์)
- Landing page + form กรอก
- AI Generator: แผนการสอน + ใบงาน + แบบทดสอบ
- Export Word/PDF
- Auth (Clerk) + Free quota
- Deploy Vercel

### Phase 2 — Growth (4 สัปดาห์)
- Content Library (free + pro tier)
- สไลด์ PowerPoint
- Stripe payment
- Infographic via puppeteer
- ครูอัปโหลด template โรงเรียน

### Phase 3 — Scale
- Text-to-video (ถ้า validate แล้วว่าต้องการ)
- Canva API integration
- Multi-school dashboard
- Analytics สำหรับผู้บริหารโรงเรียน

---

## สิ่งที่ยังต้องออกแบบ

- [ ] User Flow — ครูใช้งานยังไง step by step
- [ ] Database Schema — ตาราง users, jobs, content, files
- [ ] UI/UX Wireframe — หน้าตาแต่ละหน้า
- [ ] Business Logic — quota, rate limit, plan check
- [ ] Prompts — system prompt และ task prompt สำหรับแต่ละ agent

---

## Context ที่ทำไปแล้ว

- ทดสอบ Claude Managed Agents แล้ว ทำงานได้จริง
  - สร้าง Agent → Environment → Session → Events → Poll ได้ครบ
- มี `convert.mjs` แปลง markdown → Word (.docx)
- มี `make-lesson.mjs` สร้าง Word ตาม format โรงเรียนสะเมิงพิทยาคม
- RAG: แนะนำ upload PDF หลักสูตรแกนกลางเข้า agent โดยตรงสำหรับ MVP

---

## คู่แข่งและ Positioning

| | Magic School | Curipod | **KruAI** |
|---|---|---|---|
| ภาษาไทย | ไม่ | ไม่ | ✅ |
| หลักสูตร สพฐ. | ไม่ | ไม่ | ✅ |
| Format โรงเรียนไทย | ไม่ | ไม่ | ✅ |
| Export Word/PDF | บางส่วน | ไม่ | ✅ |
| ราคา | $3-9/เดือน (USD) | ฟรี-$8 | 199 บาท/เดือน |
