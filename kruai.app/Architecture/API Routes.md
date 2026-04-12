# API Routes

Next.js App Router — ทุก route อยู่ใน `app/api/`

---

## POST /api/generate

สร้าง generation job

**Auth:** required

**Body:**
```json
{
  "subject": "วิทยาศาสตร์",
  "grade": "ม.1",
  "unit": "ระบบสุริยะ"
}
```

**Logic:**
1. `requireAuth()` — ตรวจ Clerk session
2. `checkQuota(user)` — ตรวจ Free quota
3. ตรวจ active job ซ้ำ
4. สร้าง job record (`status = 'queued'`)
5. Trigger agent (fire-and-forget หรือ background)
6. Return `job.id`

**Response:**
```json
{ "jobId": "uuid" }
```

**Errors:**
- `401` — ไม่ได้ login
- `429` — quota เต็ม หรือมี job กำลังทำอยู่

---

## GET /api/jobs/[id]

ดูสถานะ job (ใช้ polling จาก frontend)

**Auth:** required (เจ้าของ job เท่านั้น)

**Response (processing):**
```json
{
  "id": "uuid",
  "status": "processing",
  "subject": "วิทยาศาสตร์",
  "grade": "ม.1",
  "unit": "ระบบสุริยะ",
  "createdAt": "2025-01-01T00:00:00Z"
}
```

**Response (done):**
```json
{
  "id": "uuid",
  "status": "done",
  "files": {
    "docx": "https://...",
    "pptx": "https://...",
    "pdfWorksheet": "https://...",
    "pdfQuiz": "https://...",
    "pngInfographic": "https://..."
  },
  "completedAt": "2025-01-01T00:03:42Z"
}
```

---

## GET /api/jobs

ดู job history ของ user

**Auth:** required

**Response:**
```json
[
  { "id": "uuid", "status": "done", "subject": "...", "grade": "...", "unit": "...", "createdAt": "..." },
  ...
]
```

---

## GET /api/library

ดึง Content Library (ไม่ต้อง login สำหรับ free items)

**Query params:**
- `subject` — filter วิชา
- `grade` — filter ระดับชั้น
- `type` — filter ประเภท (`worksheet` | `quiz` | `slide` | `infographic`)
- `tier` — `free` | `pro`
- `page`, `limit` — pagination

**Response:**
```json
{
  "items": [
    {
      "id": "uuid",
      "title": "...",
      "subject": "วิทยาศาสตร์",
      "grade": "ม.1",
      "type": "worksheet",
      "tier": "free",
      "thumbnailUrl": "https://...",
      "downloads": 142
    }
  ],
  "total": 50,
  "page": 1
}
```

---

## GET /api/library/[id]/download

ดาวน์โหลดไฟล์จาก Content Library

**Auth:** required ถ้า tier = 'pro'

**Logic:**
1. ดึง content record
2. ถ้า tier = 'pro' → ตรวจ plan
3. เพิ่ม `downloads += 1`
4. Return Supabase Storage signed URL (expires 60s)

---

## POST /api/webhooks/stripe

รับ event จาก Stripe

**Auth:** Stripe webhook signature (ไม่ใช้ Clerk)

**Events ที่ handle:**
- `checkout.session.completed`
- `customer.subscription.deleted`
- `invoice.payment_failed`
- `customer.subscription.updated`

ดู logic ที่ [[Business Logic#Stripe Webhook Events]]

---

## POST /api/webhooks/clerk

Sync user จาก Clerk → DB

**Events:**
- `user.created` → สร้าง user record
- `user.updated` → อัปเดต email, name

---

## Links
- [[User Flow]]
- [[Business Logic]]
- [[Database Schema]]
