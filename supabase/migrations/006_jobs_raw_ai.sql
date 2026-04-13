-- เพิ่มคอลัมน์เก็บ raw AI response ใน jobs table
-- เพื่อไม่ให้เสียข้อมูลที่เสียค่า API ไปแล้ว แม้ export จะ fail

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS raw_content_json JSONB;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS raw_media_json JSONB;
