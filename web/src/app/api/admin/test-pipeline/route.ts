import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { AuthError } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { generateAllFiles, uploadFiles } from "@/lib/export";

// Mock data ที่จำลอง AI response — ใช้ทดสอบ export + upload โดยไม่เสีย credit
const MOCK_CONTENT = {
  lessonPlan: {
    title: "การบวกและการลบจำนวนเต็ม",
    subject: "คณิตศาสตร์",
    grade: "ม.1",
    unit: "หน่วยที่ 2 จำนวนเต็ม",
    duration: "2 ชั่วโมง",
    standards: [
      "ค 1.1 ม.1/1 เข้าใจจำนวนเต็มและการดำเนินการ",
      "ค 1.1 ม.1/2 แก้ปัญหาเกี่ยวกับจำนวนเต็ม",
    ],
    objectives: [
      "นักเรียนสามารถบวกจำนวนเต็มได้ถูกต้อง",
      "นักเรียนสามารถลบจำนวนเต็มได้ถูกต้อง",
      "นักเรียนสามารถนำไปประยุกต์ใช้ในชีวิตจริงได้",
    ],
    content:
      "จำนวนเต็ม ประกอบด้วย จำนวนเต็มบวก ศูนย์ และจำนวนเต็มลบ การบวกจำนวนเต็มที่มีเครื่องหมายเดียวกันให้นำค่าสัมบูรณ์มาบวกกัน แล้วใส่เครื่องหมายตามจำนวนนั้น",
    activities: {
      introduction: {
        duration: "15 นาที",
        steps: [
          "ทบทวนเรื่องเส้นจำนวน",
          "ยกตัวอย่างสถานการณ์จริง เช่น อุณหภูมิ",
        ],
      },
      instruction: {
        duration: "30 นาที",
        steps: [
          "อธิบายหลักการบวกจำนวนเต็ม",
          "แสดงตัวอย่างบนเส้นจำนวน",
          "อธิบายหลักการลบจำนวนเต็ม",
        ],
      },
      practice: {
        duration: "25 นาที",
        steps: [
          "ทำแบบฝึกหัดเป็นกลุ่ม",
          "นำเสนอผลงานหน้าชั้นเรียน",
        ],
      },
      conclusion: {
        duration: "10 นาที",
        steps: [
          "สรุปหลักการบวกลบจำนวนเต็ม",
          "มอบหมายการบ้าน",
        ],
      },
    },
    materials: ["ใบงาน", "เส้นจำนวน", "สไลด์นำเสนอ"],
    assessment: {
      methods: ["สังเกตการมีส่วนร่วม", "ตรวจแบบฝึกหัด", "แบบทดสอบท้ายบท"],
      criteria: ["ทำแบบฝึกหัดถูกต้องร้อยละ 70 ขึ้นไป"],
    },
  },
  slides: [
    {
      title: "การบวกและการลบจำนวนเต็ม",
      content: ["คณิตศาสตร์ ม.1", "หน่วยที่ 2 จำนวนเต็ม"],
      notes: "สไลด์แนะนำหัวข้อ",
    },
    {
      title: "จำนวนเต็มคืออะไร?",
      content: [
        "จำนวนเต็มบวก: 1, 2, 3, ...",
        "ศูนย์: 0",
        "จำนวนเต็มลบ: -1, -2, -3, ...",
      ],
      notes: "อธิบายประเภทของจำนวนเต็ม",
    },
    {
      title: "การบวกจำนวนเต็ม",
      content: [
        "เครื่องหมายเดียวกัน: บวกค่าสัมบูรณ์ ใส่เครื่องหมายเดิม",
        "เครื่องหมายต่างกัน: ลบค่าสัมบูรณ์ ใส่เครื่องหมายของจำนวนที่มากกว่า",
        "ตัวอย่าง: (-3) + (-5) = -8",
      ],
    },
  ],
  infographic: {
    title: "สรุป: การบวกลบจำนวนเต็ม",
    sections: [
      {
        heading: "การบวก",
        points: [
          "เครื่องหมายเดียวกัน → บวกค่าสัมบูรณ์",
          "เครื่องหมายต่างกัน → ลบค่าสัมบูรณ์",
        ],
      },
      {
        heading: "การลบ",
        points: [
          "เปลี่ยนเป็นการบวกด้วยจำนวนตรงข้าม",
          "a - b = a + (-b)",
        ],
      },
    ],
  },
};

const MOCK_MEDIA = {
  worksheet: {
    title: "ใบงาน: การบวกและการลบจำนวนเต็ม",
    subject: "คณิตศาสตร์",
    grade: "ม.1",
    instructions: "จงหาผลลัพธ์ของการดำเนินการต่อไปนี้",
    sections: [
      {
        sectionTitle: "ตอนที่ 1: การบวกจำนวนเต็ม",
        instructions: "จงหาผลบวก",
        items: [
          { question: "(-3) + (-7) = ?" },
          { question: "5 + (-12) = ?" },
          { question: "(-8) + 15 = ?" },
        ],
      },
      {
        sectionTitle: "ตอนที่ 2: การลบจำนวนเต็ม",
        instructions: "จงหาผลลบ",
        items: [
          { question: "10 - (-4) = ?" },
          { question: "(-6) - 3 = ?" },
        ],
      },
    ],
  },
  quiz: {
    title: "แบบทดสอบ: การบวกและการลบจำนวนเต็ม",
    subject: "คณิตศาสตร์",
    grade: "ม.1",
    totalScore: 10,
    duration: "15 นาที",
    sections: [
      {
        sectionTitle: "เลือกคำตอบที่ถูกต้อง",
        items: [
          {
            question: "(-5) + (-3) มีค่าเท่ากับเท่าใด",
            choices: ["ก. 8", "ข. -8", "ค. 2", "ง. -2"],
            correctAnswer: "ข. -8",
            explanation: "จำนวนเต็มลบบวกกัน นำค่าสัมบูรณ์มาบวก 5+3=8 ใส่เครื่องหมายลบ",
          },
          {
            question: "7 - (-4) มีค่าเท่ากับเท่าใด",
            choices: ["ก. 3", "ข. -3", "ค. 11", "ง. -11"],
            correctAnswer: "ค. 11",
            explanation: "7 - (-4) = 7 + 4 = 11",
          },
        ],
      },
    ],
  },
};

export async function POST() {
  try {
    await requireAdmin();

    const results: Record<string, string> = {};

    // Step 1: สร้าง test job
    results["step1_create_job"] = "starting";
    const { data: job, error: jobErr } = await supabase
      .from("jobs")
      .insert({
        user_id: (await supabase.from("users").select("id").limit(1).single()).data?.id,
        status: "processing",
        subject: "คณิตศาสตร์",
        grade: "ม.1",
        unit: "ทดสอบระบบ",
      })
      .select("id")
      .single();

    if (jobErr || !job) {
      return NextResponse.json({ error: "สร้าง job ไม่ได้", detail: jobErr }, { status: 500 });
    }
    results["step1_create_job"] = `OK — job ${job.id}`;

    // Step 2: บันทึก raw content
    results["step2_save_content"] = "starting";
    const { error: contentErr } = await supabase
      .from("jobs")
      .update({ raw_content_json: MOCK_CONTENT })
      .eq("id", job.id);
    results["step2_save_content"] = contentErr
      ? `FAIL — ${contentErr.message}`
      : "OK";

    // Step 3: บันทึก raw media
    results["step3_save_media"] = "starting";
    const { error: mediaErr } = await supabase
      .from("jobs")
      .update({ raw_media_json: MOCK_MEDIA })
      .eq("id", job.id);
    results["step3_save_media"] = mediaErr
      ? `FAIL — ${mediaErr.message}`
      : "OK";

    // Step 4: Export — สร้างไฟล์ทั้งหมด
    results["step4_export"] = "starting";
    let files;
    try {
      files = await generateAllFiles({
        content: MOCK_CONTENT,
        media: MOCK_MEDIA,
        subject: "คณิตศาสตร์",
        grade: "ม.1",
        unit: "ทดสอบระบบ",
      });
      results["step4_export"] = `OK — docx:${files.docx?.length || 0}B pptx:${files.pptx?.length || 0}B worksheet:${files.pdfWorksheet?.length || 0}B quiz:${files.pdfQuiz?.length || 0}B infographic:${files.pngInfographic?.length || 0}B`;
    } catch (exportErr) {
      results["step4_export"] = `FAIL — ${exportErr instanceof Error ? exportErr.message : String(exportErr)}`;
      // ยัง fail → อัปเดต job เป็น failed แล้ว return
      await supabase.from("jobs").update({ status: "failed", error: `[export] ${results["step4_export"]}` }).eq("id", job.id);
      return NextResponse.json({ jobId: job.id, results });
    }

    // Step 5: Upload to Storage
    results["step5_upload"] = "starting";
    let fileUrls: Awaited<ReturnType<typeof uploadFiles>>;
    try {
      fileUrls = await uploadFiles(job.id, files);
      const uploadedKeys = Object.keys(fileUrls.urls).filter(k => fileUrls.urls[k as keyof typeof fileUrls.urls]);
      results["step5_upload"] = `OK — ${uploadedKeys.join(", ")}`;
      if (fileUrls.errors.length > 0) {
        results["step5_upload"] += ` (partial failures: ${fileUrls.errors.join(", ")})`;
      }
    } catch (uploadErr) {
      results["step5_upload"] = `FAIL — ${uploadErr instanceof Error ? uploadErr.message : String(uploadErr)}`;
      await supabase.from("jobs").update({ status: "failed", error: `[upload] ${results["step5_upload"]}` }).eq("id", job.id);
      return NextResponse.json({ jobId: job.id, results });
    }

    // Step 6: อัปเดต job → done (or partial)
    results["step6_done"] = "starting";
    const isPartial = fileUrls.errors.length > 0;
    const { error: doneErr } = await supabase
      .from("jobs")
      .update({
        status: isPartial ? "partial" : "done",
        error: isPartial ? `[upload] บางไฟล์ upload ไม่สำเร็จ: ${fileUrls.errors.join(", ")}` : null,
        file_docx: fileUrls.urls.docx || null,
        file_pptx: fileUrls.urls.pptx || null,
        file_pdf_worksheet: fileUrls.urls.pdfWorksheet || null,
        file_pdf_quiz: fileUrls.urls.pdfQuiz || null,
        file_png_infographic: fileUrls.urls.pngInfographic || null,
        completed_at: new Date().toISOString(),
      })
      .eq("id", job.id);
    results["step6_done"] = doneErr
      ? `FAIL — ${doneErr.message}`
      : isPartial ? "PARTIAL — some uploads failed" : "OK";

    return NextResponse.json({ jobId: job.id, results });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "เกิดข้อผิดพลาด" },
      { status: 500 }
    );
  }
}
