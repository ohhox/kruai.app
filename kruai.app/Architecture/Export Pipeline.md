# Export Pipeline

รันใน Linux cloud container ของ Anthropic

---

## Flow

```
รับ JSON content
→ write: generate.mjs
→ bash: npm install docx pptx-js pdf-lib
→ bash: node generate.mjs (parallel)
   - สร้าง .docx  (แผนการสอน)
   - สร้าง .pptx  (สไลด์)
   - สร้าง .pdf   (ใบงาน, แบบทดสอบ)
→ read binary → base64
→ upload Supabase Storage
→ คืน download URL
```

---

## Output Files

| ไฟล์ | ประเภท | หมายเหตุ |
|---|---|---|
| แผนการสอน | `.docx` | ตาม format โรงเรียน |
| สไลด์ | `.pptx` | |
| ใบงาน + แบบฝึกหัด | `.pdf` | |
| แบบทดสอบ + เฉลย | `.pdf` | |
| Infographic | PNG | HTML → PNG via puppeteer |

---

## รูปภาพในสื่อ

| ประเภท | วิธี | Phase |
|---|---|---|
| ภาพประกอบ | Unsplash / Pexels API (CC0) | Phase 1 |
| Infographic | HTML → PNG via puppeteer | Phase 1 |
| Animated slides | PowerPoint animation | Phase 2 |
| Text-to-Video | รอ validate demand ก่อน | Phase 3 |

---

## สถานะ
- [x] มี `convert.mjs` — แปลง markdown → Word (.docx)
- [x] มี `make-lesson.mjs` — สร้าง Word ตาม format โรงเรียนสะเมิงพิทยาคม

## Links
- [[Agent Design]]
- [[Supabase]]
