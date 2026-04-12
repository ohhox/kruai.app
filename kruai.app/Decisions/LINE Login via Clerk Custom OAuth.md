# Decision: LINE Login via Clerk Custom OAuth

---

## ทำไมต้องมี LINE Login

- ครูไทยใช้ LINE เป็นหลัก — penetration สูงมากในกลุ่มเป้าหมาย
- ลด friction การสมัคร: ไม่ต้องสร้าง account ใหม่
- เพิ่ม trust: ครูคุ้นเคยกับ LINE อยู่แล้ว

---

## ทำไมใช้ Clerk Custom OAuth (ไม่ทำเอง)

- ไม่ต้อง implement OAuth flow เอง (ลด bug, ลด security risk)
- Clerk จัดการ session, token refresh, user merging ให้หมด
- Code ฝั่ง app ใช้ `auth()` เหมือนเดิม ไม่ต้องแยก logic

---

## ข้อควรระวัง

| ประเด็น | รายละเอียด |
|---|---|
| Clerk plan | Custom OAuth ต้องใช้ Clerk Pro plan ขึ้นไป |
| Email | LINE ไม่บังคับ email → Clerk จะ prompt กรอกเพิ่ม |
| LINE userId | เป็น per-channel — ถ้า recreate channel จะทำให้ user เชื่อมไม่ได้ |
| Callback URL | ต้องใส่ Clerk callback URL ใน LINE Developers Console |

---

## ขั้นตอนการตั้งค่า

ดูรายละเอียดที่ [[Clerk Auth#LINE Login (Custom OAuth)]]

---

## Links
- [[Clerk Auth]]
- [[User Flow]]
