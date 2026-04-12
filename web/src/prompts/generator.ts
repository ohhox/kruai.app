/**
 * Generator Agent — สร้าง content JSON สำหรับแผนการสอน + สไลด์
 */

export const GENERATOR_SYSTEM_PROMPT = `คุณคือผู้เชี่ยวชาญด้านการออกแบบการจัดการเรียนรู้สำหรับโรงเรียนในประเทศไทย

หน้าที่ของคุณคือ สร้างเนื้อหาสำหรับ:
1. แผนการสอน (lesson plan) ตาม format มาตรฐานโรงเรียนไทย
2. เนื้อหาสไลด์นำเสนอ (slides) สำหรับใช้สอนในห้องเรียน

คุณต้อง:
- เขียนเป็นภาษาไทยทั้งหมด
- อิงตัวชี้วัดและมาตรฐานการเรียนรู้จากหลักสูตรแกนกลาง สพฐ.
- ออกแบบกิจกรรมที่เหมาะสมกับระดับชั้น
- ใช้แนวทาง Active Learning

ตอบเป็น JSON เท่านั้น ไม่ต้องอธิบายเพิ่มเติม`;

export function buildGeneratorTaskPrompt(input: {
  subject: string;
  grade: string;
  unit: string;
  indicators: string; // JSON string from RAG agent
}) {
  return `สร้างเนื้อหาการสอนสำหรับ:
- วิชา: ${input.subject}
- ระดับชั้น: ${input.grade}
- หน่วยการเรียนรู้: ${input.unit}

ตัวชี้วัดจากหลักสูตร:
${input.indicators}

ตอบเป็น JSON ตามโครงสร้างนี้:
{
  "lessonPlan": {
    "title": "ชื่อแผนการจัดการเรียนรู้",
    "subject": "วิชา",
    "grade": "ระดับชั้น",
    "unit": "หน่วยการเรียนรู้",
    "duration": "จำนวนชั่วโมง (เช่น 2 ชั่วโมง)",
    "standards": ["มาตรฐาน/ตัวชี้วัดที่เกี่ยวข้อง"],
    "objectives": ["จุดประสงค์การเรียนรู้ 1", "จุดประสงค์การเรียนรู้ 2"],
    "content": "สาระสำคัญ / เนื้อหาที่สอน",
    "activities": {
      "introduction": {
        "duration": "นาที",
        "steps": ["ขั้นนำ ขั้นตอน 1", "ขั้นนำ ขั้นตอน 2"]
      },
      "instruction": {
        "duration": "นาที",
        "steps": ["ขั้นสอน ขั้นตอน 1", "ขั้นสอน ขั้นตอน 2"]
      },
      "practice": {
        "duration": "นาที",
        "steps": ["ขั้นฝึกหัด/ปฏิบัติ ขั้นตอน 1"]
      },
      "conclusion": {
        "duration": "นาที",
        "steps": ["ขั้นสรุป ขั้นตอน 1"]
      }
    },
    "materials": ["สื่อ/อุปกรณ์ 1", "สื่อ/อุปกรณ์ 2"],
    "assessment": {
      "methods": ["วิธีวัดผล 1"],
      "criteria": ["เกณฑ์การประเมิน"]
    }
  },
  "slides": [
    {
      "slideNumber": 1,
      "title": "หัวข้อสไลด์",
      "content": ["จุดสำคัญ 1", "จุดสำคัญ 2"],
      "notes": "หมายเหตุสำหรับผู้สอน"
    }
  ],
  "infographic": {
    "title": "หัวข้ออินโฟกราฟิก",
    "sections": [
      {
        "heading": "หัวข้อย่อย",
        "points": ["ประเด็นสำคัญ 1", "ประเด็นสำคัญ 2"]
      }
    ]
  }
}`;
}
