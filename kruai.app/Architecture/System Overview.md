# System Overview

KruAI — SaaS สำหรับครูไทย ช่วยสร้างสื่อการสอนและแผนการสอนอัตโนมัติด้วย AI ภายใน 3-5 นาที

**จุดแข็ง:** Deep localization — ภาษาไทย + หลักสูตรแกนกลาง สพฐ. + format เอกสารมาตรฐานโรงเรียน

---

## Architecture Diagram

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

## Links
- [[Agent Design]]
- [[Database Schema]]
- [[Export Pipeline]]
