# Claude Managed Agents

ใช้เป็น AI engine หลักของ KruAI

---

## Pattern การใช้งาน

```
สร้าง Agent
→ สร้าง Environment
→ สร้าง Session
→ ส่ง Events
→ Poll ผลลัพธ์
```

## สถานะ
- [x] ทดสอบแล้ว ทำงานได้จริง — ครบทุก step

---

## Agents ใน KruAI
- [[Agent Design#Generator Agent]]
- [[Agent Design#Media Agent]]
- [[Agent Design#RAG Agent]]

---

## Notes
- รัน parallel ได้ — Generator + Media + RAG ทำงานพร้อมกัน
- Export agent รันใน Linux cloud container จริง (npm install ได้)
