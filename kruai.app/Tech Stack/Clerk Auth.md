# Clerk Auth

ใช้สำหรับ Authentication & Session management

---

## Social Login

| Provider | Built-in Clerk | หมายเหตุ |
|---|---|---|
| Google | ✅ | เปิดใน Clerk Dashboard ได้เลย |
| LINE | ❌ | ต้องใช้ Custom OAuth |

---

## LINE Login (Custom OAuth)

LINE ไม่มีใน Clerk built-in → ใช้ **Custom OAuth Provider**

### ขั้นตอนตั้งค่า

**1. สร้าง LINE Login Channel**
- เข้า LINE Developers Console
- สร้าง Provider → สร้าง Channel (LINE Login)
- เปิด "Web app" → ใส่ Callback URL:
  `https://accounts.kruai.app/v1/oauth_callback` (Clerk OAuth callback)
- คัดลอก `Channel ID` และ `Channel Secret`

**2. ตั้งค่าใน Clerk Dashboard**
- Settings → SSO → Custom OAuth Providers → Add
- ใส่ค่าดังนี้:

```
Name:                LINE
Client ID:           {Channel ID}
Client Secret:       {Channel Secret}
Authorization URL:   https://access.line.me/oauth2/v2.1/authorize
Token URL:           https://api.line.me/oauth2/v2.1/token
User Info URL:       https://api.line.me/v2/profile
Scopes:              profile openid email
```

**3. Mapping User Info**
LINE `/v2/profile` คืนค่า:
```json
{
  "userId": "Uxxxxx",
  "displayName": "ชื่อ",
  "pictureUrl": "https://..."
}
```

> ⚠️ **Gotcha:** LINE ไม่ส่ง `email` ใน `/v2/profile` เสมอไป  
> ต้องขอ scope `email` และ user ต้องยืนยัน email ใน LINE app ก่อน  
> ถ้าไม่มี email → Clerk จะขอให้กรอก email ใน sign-up form

---

## หน้าที่ใน KruAI

- Google login + LINE login
- Session management
- Plan check (Free / Pro / โรงเรียน)
- Quota tracking

---

## Webhook: user.created

เมื่อ user สมัครผ่านช่องทางใดก็ตาม Clerk จะ POST `/api/webhooks/clerk`
→ สร้าง user record ใน DB

```typescript
// app/api/webhooks/clerk/route.ts
export async function POST(req: Request) {
  const event = await verifyClerkWebhook(req)

  if (event.type === 'user.created') {
    await db.users.create({
      clerk_id: event.data.id,
      email: event.data.email_addresses[0]?.email_address ?? null,
      name: event.data.first_name + ' ' + event.data.last_name,
      plan: 'free',
      quota_used: 0,
      quota_reset: firstDayOfNextMonth()
    })
  }
}
```

---

## Notes & Gotchas

- Clerk Custom OAuth อยู่ใน **Pro plan ขึ้นไป** (ตรวจสอบ pricing ก่อน)
- LINE `userId` เป็น per-channel — ถ้าสร้าง channel ใหม่ ID จะเปลี่ยน
