# Business Logic

---

## Quota System

### กฎ
| Plan | ชุด/เดือน |
|---|---|
| Free | 5 |
| Pro | ไม่จำกัด |
| School | ไม่จำกัด (ทุก user ในโรงเรียน) |

### Logic ตอน POST /api/generate

```
1. ดึง user จาก DB ด้วย clerk_id
2. ถ้า plan = 'free':
   a. ถ้า quota_reset < วันนี้ → reset quota_used = 0, quota_reset = วันแรกของเดือนหน้า
   b. ถ้า quota_used >= 5 → return 429 "ถึงโควต้าแล้ว"
   c. เพิ่ม quota_used += 1
3. ถ้า plan = 'pro' หรือ 'school' → ผ่านได้เลย ไม่นับ quota
```

### Quota Reset
- reset ทุกวันที่ 1 ของเดือน
- ใช้ `quota_reset` field เปรียบเทียบ ไม่ต้องมี cron job (lazy reset)

---

## Plan Check Middleware

```typescript
// lib/auth.ts
export async function requireAuth(req) {
  const { userId } = auth()             // Clerk
  if (!userId) throw new Error('401')
  
  const user = await db.users.findBy({ clerk_id: userId })
  if (!user) throw new Error('401')
  
  return user
}

export async function requirePro(user) {
  if (user.plan === 'free') throw new Error('403: upgrade required')
}

export async function checkQuota(user) {
  if (user.plan !== 'free') return      // pro/school ไม่ต้องเช็ค
  
  const now = new Date()
  if (user.quota_reset < now) {
    // lazy reset
    await db.users.update(user.id, {
      quota_used: 0,
      quota_reset: firstDayOfNextMonth()
    })
    user.quota_used = 0
  }
  
  if (user.quota_used >= 5) throw new Error('429: quota exceeded')
}
```

---

## Job Processing

### States

```
queued → processing → done
                    ↘ failed
```

### Worker Flow (ใน API route หรือ background)

```
1. สร้าง job (status = 'queued')
2. สร้าง Claude Managed Agent session
3. อัปเดต job: status = 'processing', agent_session_id = session.id
4. Agent ทำงาน (async):
   - RAG: ค้นตัวชี้วัด
   - Generator: สร้าง content JSON
   - Export: สร้างไฟล์ + upload Supabase
5. เมื่อเสร็จ → อัปเดต job:
   status = 'done'
   file_docx = URL
   file_pptx = URL
   ...
   completed_at = now()
6. ถ้า error → status = 'failed', error = message
```

---

## Rate Limiting

- **Free:** สูงสุด 5 ชุด/เดือน (quota system)
- **Rate limit per request:** 1 job ต่อครั้ง — ถ้ามี job ที่ status = 'processing' อยู่แล้วให้ block
- ใช้ Vercel Edge middleware หรือ upstash/ratelimit สำหรับ DDoS protection

```typescript
// ตรวจสอบก่อนสร้าง job
const activeJob = await db.jobs.findOne({
  user_id: user.id,
  status: 'processing'
})
if (activeJob) throw new Error('429: job already in progress')
```

---

## Stripe Webhook Events

| Event | Action |
|---|---|
| `checkout.session.completed` | อัปเดต `user.plan = 'pro'` |
| `customer.subscription.deleted` | อัปเดต `user.plan = 'free'` |
| `invoice.payment_failed` | ส่ง email แจ้งเตือน (Resend) |
| `customer.subscription.updated` | sync plan กับ Stripe |

---

## Links
- [[User Flow]]
- [[API Routes]]
- [[Database Schema]]
- [[Stripe]]
- [[Clerk Auth]]
