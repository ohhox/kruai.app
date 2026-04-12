import Anthropic from "@anthropic-ai/sdk";
import { supabase } from "./supabase";
import { RAG_SYSTEM_PROMPT, buildRagTaskPrompt } from "@/prompts/rag";
import {
  GENERATOR_SYSTEM_PROMPT,
  buildGeneratorTaskPrompt,
} from "@/prompts/generator";
import { MEDIA_SYSTEM_PROMPT, buildMediaTaskPrompt } from "@/prompts/media";
import { generateAllFiles, uploadFiles } from "./export";

const anthropic = new Anthropic();

interface JobInput {
  subject: string;
  grade: string;
  unit: string;
}

/**
 * เรียก Claude Messages API แล้วดึง JSON จาก response
 */
async function callAgent(systemPrompt: string, taskPrompt: string): Promise<string> {
  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8192,
    system: systemPrompt,
    messages: [{ role: "user", content: taskPrompt }],
  });

  const textBlock = message.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("ไม่ได้รับ response จาก AI");
  }

  return textBlock.text;
}

/**
 * Extract JSON from a response that may contain markdown code fences
 */
function extractJson(text: string): string {
  // Try to extract from ```json ... ``` blocks
  const jsonMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)```/);
  if (jsonMatch) {
    return jsonMatch[1].trim();
  }
  // Otherwise return as-is (hopefully raw JSON)
  return text.trim();
}

/**
 * Process a generation job: RAG → Generator → Media → Export → Upload
 * เรียกจาก POST /api/generate แบบ fire-and-forget
 */
export async function processJob(jobId: string, input: JobInput): Promise<void> {
  try {
    // อัปเดตสถานะ → processing
    await supabase
      .from("jobs")
      .update({ status: "processing" })
      .eq("id", jobId);

    // Step 1: RAG — ค้นตัวชี้วัด
    const ragResponse = await callAgent(
      RAG_SYSTEM_PROMPT,
      buildRagTaskPrompt(input)
    );
    const indicatorsJson = extractJson(ragResponse);

    // Step 2: Generator — สร้าง content JSON (แผนการสอน + สไลด์ + infographic)
    const generatorResponse = await callAgent(
      GENERATOR_SYSTEM_PROMPT,
      buildGeneratorTaskPrompt({
        ...input,
        indicators: indicatorsJson,
      })
    );
    const contentJson = extractJson(generatorResponse);

    // Step 3: Media — สร้างใบงาน + แบบทดสอบ
    const mediaResponse = await callAgent(
      MEDIA_SYSTEM_PROMPT,
      buildMediaTaskPrompt({
        ...input,
        contentJson,
      })
    );
    const mediaJson = extractJson(mediaResponse);

    // Parse all JSON
    const content = JSON.parse(contentJson);
    const media = JSON.parse(mediaJson);

    // Step 4: Export — สร้างไฟล์ทั้งหมด
    const files = await generateAllFiles({
      content,
      media,
      subject: input.subject,
      grade: input.grade,
      unit: input.unit,
    });

    // Step 5: Upload to Supabase Storage
    const storagePath = `${jobId}`;
    const fileUrls = await uploadFiles(storagePath, files);

    // Step 6: อัปเดต job → done
    await supabase
      .from("jobs")
      .update({
        status: "done",
        file_docx: fileUrls.docx || null,
        file_pptx: fileUrls.pptx || null,
        file_pdf_worksheet: fileUrls.pdfWorksheet || null,
        file_pdf_quiz: fileUrls.pdfQuiz || null,
        file_png_infographic: fileUrls.pngInfographic || null,
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId);
  } catch (err) {
    console.error(`Job ${jobId} failed:`, err);

    const errorMessage =
      err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการสร้างสื่อ";

    await supabase
      .from("jobs")
      .update({
        status: "failed",
        error: errorMessage,
      })
      .eq("id", jobId);
  }
}
