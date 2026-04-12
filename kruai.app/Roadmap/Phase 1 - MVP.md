# Phase 1 — MVP (4 สัปดาห์)

---

## Checklist

- [ ] Landing page + form กรอก input
- [ ] AI Generator: แผนการสอน + ใบงาน + แบบทดสอบ
- [ ] Export Word (.docx) + PDF
- [ ] Auth (Clerk) + Free quota (5 ชุด/เดือน)
- [ ] Deploy บน Vercel

---

## สิ่งที่ทำไปแล้ว

- [x] ทดสอบ Claude Managed Agents — ทำงานได้จริง
- [x] `convert.mjs` — markdown → Word (.docx)
- [x] `make-lesson.mjs` — Word ตาม format โรงเรียนสะเมิงพิทยาคม

---

## สิ่งที่ยังต้องออกแบบ

- [ ] User Flow — ดู [[Unresolved Questions]]
- [ ] Database Schema — ดู [[Database Schema]]
- [ ] UI/UX Wireframe
- [ ] Business Logic (quota, rate limit, plan check)
- [ ] Prompts — ดู [[Generator Agent Prompt]], [[Media Agent Prompt]], [[RAG Agent Prompt]]
