# User Flow

---

## 1. ครูเข้าสู่ระบบครั้งแรก

```
เปิด kruai.app
→ เห็น Landing page
→ กด "เริ่มใช้งาน" หรือ "ลองฟรี"
→ Clerk popup:
   ┌──────────────────────────┐
   │  [เข้าสู่ระบบด้วย LINE]  │
   │  [เข้าสู่ระบบด้วย Google] │
   └──────────────────────────┘
→ เลือก LINE หรือ Google
→ Clerk webhook: user.created
   → สร้าง user record ใน DB (plan = 'free', quota_used = 0)
→ Redirect → /dashboard
```

> LINE login เหมาะกว่าสำหรับครูไทย — ใช้ LINE อยู่แล้วทุกคน ไม่ต้องจำ password ใหม่

---

## 2. ครูสร้างสื่อการสอน (AI Generator)

```
/dashboard
→ กด "สร้างสื่อใหม่"
→ /generate (form)
   ┌─────────────────────────────┐
   │ วิชา:          [Dropdown]   │
   │ ระดับชั้น:     [Dropdown]   │
   │ หน่วยการเรียน: [Text input] │
   │           [กด "สร้าง"]      │
   └─────────────────────────────┘
→ API: POST /api/generate
   - check auth
   - check quota
   - สร้าง job record (status = 'queued')
→ Redirect → /jobs/[id] (polling page)
   - แสดง progress UI
   - poll GET /api/jobs/[id] ทุก 3 วินาที
→ เมื่อ status = 'done'
   - แสดงปุ่ม Download แต่ละไฟล์
   - แสดง preview infographic
```

---

## 3. ครูดาวน์โหลดไฟล์

```
/jobs/[id]
→ กด Download (.docx / .pptx / .pdf)
→ GET /api/jobs/[id]/download?type=docx
   - check auth (ไฟล์ต้องเป็นของ user นี้)
   - redirect → Supabase Storage signed URL
→ Browser download ไฟล์
```

---

## 4. ครูใช้ Content Library

```
/library
→ Filter: วิชา / ระดับชั้น / ประเภท / ฟรี-Pro
→ เห็น card แต่ละชิ้น
→ คลิก card
   - ถ้า tier = 'free' → ดาวน์โหลดได้เลย (ไม่ต้อง login)
   - ถ้า tier = 'pro' + ไม่ได้ login → popup "เข้าสู่ระบบ"
   - ถ้า tier = 'pro' + plan = 'free' → popup "อัปเกรด Pro"
   - ถ้า tier = 'pro' + plan = 'pro'/'school' → ดาวน์โหลดได้
```

---

## 5. ครูอัปเกรดเป็น Pro

```
/pricing หรือ popup อัปเกรด
→ เลือกแผน "ครู Pro 199 บาท/เดือน"
→ กด "สมัครสมาชิก"
→ Stripe Checkout page
→ ชำระเงิน
→ Stripe webhook → POST /api/webhooks/stripe
   - อัปเดต user.plan = 'pro'
→ Redirect → /dashboard พร้อม success message
```

---

## 6. ครูดู Job History

```
/dashboard
→ เห็น list งานที่สร้างไว้
→ คลิก job เก่า → /jobs/[id]
→ ดาวน์โหลดซ้ำได้ (ไฟล์ยังอยู่ใน Supabase Storage)
```

---

## Page Map

```
/                    Landing page
/dashboard           หน้าหลักหลัง login
/generate            Form สร้างสื่อ
/jobs/[id]           ติดตามสถานะ + download
/library             Content Library
/pricing             ตารางราคา
/api/generate        POST — สร้าง job
/api/jobs/[id]       GET — ดูสถานะ job
/api/webhooks/stripe POST — รับ Stripe events
```

---

## Links
- [[Business Logic]]
- [[API Routes]]
- [[System Overview]]
