# Agent Design

ใช้ [[Claude Managed Agents]] — รัน 3 agents parallel

---

## Generator Agent
- **Input:** วิชา, ระดับชั้น, หน่วยการเรียนรู้
- **Output:** content JSON (แผนการสอน + สไลด์)
- **Prompt:** [[Generator Agent Prompt]]

## Media Agent
- **Input:** content JSON
- **Output:** ใบงาน + แบบทดสอบ + เฉลย
- **Prompt:** [[Media Agent Prompt]]

## RAG Agent
- **Input:** วิชา + ระดับชั้น
- **Output:** ตัวชี้วัดจากหลักสูตรแกนกลาง สพฐ.
- **Strategy:** upload PDF หลักสูตรแกนกลางเข้า agent โดยตรง (MVP)
- **Prompt:** [[RAG Agent Prompt]]

---

## Export Pipeline
ดูรายละเอียดที่ [[Export Pipeline]]

## สถานะ
- [x] ทดสอบ Claude Managed Agents แล้ว — สร้าง Agent → Environment → Session → Events → Poll ได้ครบ
