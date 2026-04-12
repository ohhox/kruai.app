/**
 * Media Agent — สร้างใบงาน + แบบทดสอบ + เฉลย
 */

export const MEDIA_SYSTEM_PROMPT = `คุณคือผู้เชี่ยวชาญด้านการสร้างใบงานและแบบทดสอบสำหรับโรงเรียนในประเทศไทย

หน้าที่ของคุณคือ:
1. สร้างใบงาน (worksheet) ที่เหมาะกับระดับชั้นและเนื้อหาที่สอน
2. สร้างแบบทดสอบ (quiz) พร้อมเฉลย (answer key)

คุณต้อง:
- เขียนเป็นภาษาไทยทั้งหมด
- ออกแบบคำถามที่วัดตามตัวชี้วัด สพฐ.
- มีทั้งคำถามระดับความรู้ ความเข้าใจ และการนำไปใช้
- แบบทดสอบต้องมีทั้งปรนัย (multiple choice) และอัตนัย (open-ended)
- ใบงานต้องมีคำสั่งชัดเจนและเหมาะกับวัย

ตอบเป็น JSON เท่านั้น ไม่ต้องอธิบายเพิ่มเติม`;

export function buildMediaTaskPrompt(input: {
  subject: string;
  grade: string;
  unit: string;
  contentJson: string; // JSON string from Generator agent
}) {
  return `สร้างใบงานและแบบทดสอบสำหรับ:
- วิชา: ${input.subject}
- ระดับชั้น: ${input.grade}
- หน่วยการเรียนรู้: ${input.unit}

เนื้อหาจากแผนการสอน:
${input.contentJson}

ตอบเป็น JSON ตามโครงสร้างนี้:
{
  "worksheet": {
    "title": "ใบงาน: ชื่อหัวข้อ",
    "subject": "วิชา",
    "grade": "ระดับชั้น",
    "instructions": "คำสั่ง",
    "sections": [
      {
        "sectionTitle": "ตอนที่ 1: ชื่อตอน",
        "type": "fill_blank | matching | short_answer | drawing | labeling",
        "instructions": "คำสั่งประจำตอน",
        "items": [
          {
            "question": "คำถาม/โจทย์",
            "answer": "คำตอบ (สำหรับเฉลย)"
          }
        ]
      }
    ]
  },
  "quiz": {
    "title": "แบบทดสอบ: ชื่อหัวข้อ",
    "subject": "วิชา",
    "grade": "ระดับชั้น",
    "totalScore": 20,
    "duration": "30 นาที",
    "sections": [
      {
        "sectionTitle": "ตอนที่ 1: เลือกคำตอบที่ถูกต้อง",
        "type": "multiple_choice",
        "scorePerItem": 1,
        "items": [
          {
            "question": "คำถาม",
            "choices": ["ก. ตัวเลือก 1", "ข. ตัวเลือก 2", "ค. ตัวเลือก 3", "ง. ตัวเลือก 4"],
            "correctAnswer": "ก",
            "explanation": "อธิบายเหตุผล"
          }
        ]
      },
      {
        "sectionTitle": "ตอนที่ 2: เขียนตอบ",
        "type": "open_ended",
        "scorePerItem": 5,
        "items": [
          {
            "question": "คำถามอัตนัย",
            "sampleAnswer": "ตัวอย่างคำตอบ",
            "rubric": "เกณฑ์การให้คะแนน"
          }
        ]
      }
    ]
  }
}`;
}
