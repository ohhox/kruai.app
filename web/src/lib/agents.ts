import Anthropic from "@anthropic-ai/sdk";
import { supabase } from "./supabase";
import { RAG_SYSTEM_PROMPT, buildRagTaskPrompt } from "@/prompts/rag";
import {
  GENERATOR_SYSTEM_PROMPT,
  buildGeneratorTaskPrompt,
} from "@/prompts/generator";
import { MEDIA_SYSTEM_PROMPT, buildMediaTaskPrompt } from "@/prompts/media";
import { generateAllFiles, uploadFiles } from "./export";
import { sendAlert } from "./alerts";

const anthropic = new Anthropic();

interface JobInput {
  subject: string;
  grade: string;
  unit: string;
}

interface AgentResult {
  text: string;
  truncated: boolean;
}

/**
 * เรียก Claude Messages API แล้วดึง text จาก response
 * คืน text เสมอ (แม้ truncate) เพื่อให้ caller save raw ก่อน throw
 */
async function callAgent(systemPrompt: string, taskPrompt: string): Promise<AgentResult> {
  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 16384,
    system: systemPrompt + "\n\nสำคัญมาก: ตอบเป็น raw JSON เท่านั้น ห้ามครอบด้วย ```json หรือ markdown code fence ใดๆ ทำให้กระชับ",
    messages: [{ role: "user", content: taskPrompt }],
  });

  const textBlock = message.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("ไม่ได้รับ response จาก AI");
  }

  return {
    text: textBlock.text,
    truncated: message.stop_reason === "max_tokens",
  };
}

/**
 * Extract JSON from a response that may contain markdown code fences
 */
export function extractJson(text: string): string {
  let cleaned = text.trim();

  // Strip leading/trailing ```json or ``` fences
  const fenceMatch = cleaned.match(/^```(?:json)?\s*\n([\s\S]*?)\n\s*```\s*$/);
  if (fenceMatch) {
    return fenceMatch[1].trim();
  }

  // Also try without newline requirement (single-line fence)
  const inlineMatch = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```\s*$/);
  if (inlineMatch) {
    return inlineMatch[1].trim();
  }

  // Strip any text before the first { and after the last }
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }

  return cleaned;
}

/**
 * Process a generation job: RAG → Generator → Media → Export → Upload
 * เรียกจาก POST /api/generate แบบ fire-and-forget
 */
export async function processJob(jobId: string, input: JobInput): Promise<void> {
  let step = "init";

  try {
    // อัปเดตสถานะ → processing
    await supabase
      .from("jobs")
      .update({ status: "processing" })
      .eq("id", jobId);

    // ── Step 1: RAG — ค้นตัวชี้วัด ──
    step = "rag";
    const ragResult = await callAgent(
      RAG_SYSTEM_PROMPT,
      buildRagTaskPrompt(input)
    );
    const indicatorsJson = extractJson(ragResult.text);

    // บันทึก RAG response ทันที (เสีย credit ไปแล้ว ต้องเก็บไว้)
    await supabase
      .from("jobs")
      .update({ raw_content_json: { _rag_text: indicatorsJson } })
      .eq("id", jobId);

    if (ragResult.truncated) {
      throw new Error("RAG response ถูกตัดเพราะยาวเกินไป (max_tokens)");
    }

    // ── Step 2: Generator — สร้าง content JSON ──
    step = "generator";
    const generatorResult = await callAgent(
      GENERATOR_SYSTEM_PROMPT,
      buildGeneratorTaskPrompt({
        ...input,
        indicators: indicatorsJson,
      })
    );
    const contentJson = extractJson(generatorResult.text);

    // บันทึก raw ทันที — เก็บ RAG ไว้ด้วย
    const { error: rawContentErr } = await supabase
      .from("jobs")
      .update({ raw_content_json: { _rag_text: indicatorsJson, _raw_text: contentJson } })
      .eq("id", jobId);
    if (rawContentErr) console.error("Save raw content failed:", rawContentErr);

    // ตรวจ truncation หลัง save raw
    if (generatorResult.truncated) {
      throw new Error("Generator response ถูกตัดเพราะยาวเกินไป (max_tokens)");
    }

    // parse → ถ้า fail raw ก็บันทึกไปแล้ว
    step = "parse_content";
    const content: Record<string, unknown> = JSON.parse(contentJson);

    // parse สำเร็จ → อัปเดตเป็น parsed JSON (เก็บ RAG ไว้ด้วย)
    const { error: parsedContentErr } = await supabase
      .from("jobs")
      .update({ raw_content_json: { ...content, _rag_text: indicatorsJson } })
      .eq("id", jobId);
    if (parsedContentErr) console.error("Save parsed content failed:", parsedContentErr);

    // ── Step 3: Media — สร้างใบงาน + แบบทดสอบ ──
    step = "media";
    const mediaResult = await callAgent(
      MEDIA_SYSTEM_PROMPT,
      buildMediaTaskPrompt({
        ...input,
        contentJson,
      })
    );
    const mediaJson = extractJson(mediaResult.text);

    // บันทึก raw ทันที
    const { error: rawMediaErr } = await supabase
      .from("jobs")
      .update({ raw_media_json: { _raw_text: mediaJson } })
      .eq("id", jobId);
    if (rawMediaErr) console.error("Save raw media failed:", rawMediaErr);

    // ตรวจ truncation หลัง save raw
    if (mediaResult.truncated) {
      throw new Error("Media response ถูกตัดเพราะยาวเกินไป (max_tokens)");
    }

    // parse
    step = "parse_media";
    const media: Record<string, unknown> = JSON.parse(mediaJson);

    const { error: parsedMediaErr } = await supabase
      .from("jobs")
      .update({ raw_media_json: media })
      .eq("id", jobId);
    if (parsedMediaErr) console.error("Save parsed media failed:", parsedMediaErr);

    // ── Step 4: Export — สร้างไฟล์ทั้งหมด ──
    step = "export";
    const files = await generateAllFiles({
      content,
      media,
      subject: input.subject,
      grade: input.grade,
      unit: input.unit,
    });

    // ── Step 5: Upload to Supabase Storage ──
    step = "upload";
    const storagePath = `${jobId}`;
    const { urls: fileUrls, errors: uploadErrors } = await uploadFiles(storagePath, files);

    // ── Step 6: Done (or partial if some uploads failed) ──
    const isPartial = uploadErrors.length > 0;
    if (isPartial) {
      sendAlert({
        type: "pipeline_error",
        severity: "warning",
        message: `[upload] Job บางไฟล์ upload ไม่สำเร็จ: ${uploadErrors.join(", ")}`,
        metadata: { job_id: jobId, step: "upload", errors: uploadErrors },
      });
    }
    await supabase
      .from("jobs")
      .update({
        status: isPartial ? "partial" : "done",
        error: isPartial ? `[upload] บางไฟล์ upload ไม่สำเร็จ: ${uploadErrors.join(", ")}` : null,
        file_docx: fileUrls.docx || null,
        file_pptx: fileUrls.pptx || null,
        file_pdf_worksheet: fileUrls.pdfWorksheet || null,
        file_pdf_quiz: fileUrls.pdfQuiz || null,
        file_png_infographic: fileUrls.pngInfographic || null,
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId);
  } catch (err) {
    console.error(`Job ${jobId} failed at step [${step}]:`, err);

    const errorMessage =
      err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการสร้างสื่อ";

    // Alert: pipeline error — critical เพราะเสีย AI credit ไปแล้ว
    sendAlert({
      type: "pipeline_error",
      severity: "critical",
      message: `[${step}] ${errorMessage}`,
      metadata: {
        job_id: jobId,
        step,
        stack: err instanceof Error ? err.stack : undefined,
      },
    });

    await supabase
      .from("jobs")
      .update({
        status: "failed",
        error: `[${step}] ${errorMessage}`,
      })
      .eq("id", jobId);
  }
}
