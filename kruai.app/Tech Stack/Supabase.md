# Supabase

ใช้ 3 services ใน KruAI

---

## PostgreSQL
เก็บ users, jobs, content — ดู [[Database Schema]]

## File Storage
เก็บ output files — `.docx`, `.pptx`, `.pdf`
- upload หลัง [[Export Pipeline]] เสร็จ
- คืน download URL ให้ครู

## pgvector (Vector Store)
เก็บ embeddings หลักสูตรแกนกลาง สพฐ.
- ใช้กับ [[Agent Design#RAG Agent]]

---

## Notes & Gotchas

> เพิ่มเติมที่นี่เวลาเจอ issue
