import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

const agentsSource = readFileSync(
  resolve(__dirname, "../agents.ts"),
  "utf-8"
);

describe("agents.ts — truncation safety", () => {
  it("callAgent returns AgentResult with text + truncated (never throws on max_tokens)", () => {
    // callAgent ต้อง return { text, truncated } ไม่ใช่ throw
    expect(agentsSource).toContain("truncated: message.stop_reason === \"max_tokens\"");
    expect(agentsSource).toContain("return {");

    // ต้องไม่มี throw ที่เกี่ยวกับ max_tokens ใน callAgent
    // (throw ต้องอยู่ใน processJob หลัง save raw)
    const callAgentBlock = agentsSource.slice(
      agentsSource.indexOf("async function callAgent"),
      agentsSource.indexOf("function extractJson")
    );
    expect(callAgentBlock).not.toContain('throw new Error("AI response ถูกตัด');
  });

  it("RAG response is saved to DB before generator step", () => {
    // processJob ต้อง save RAG response (indicatorsJson) ก่อนเรียก generator
    const ragSavePos = agentsSource.indexOf("_rag_text: indicatorsJson");
    const generatorCallPos = agentsSource.indexOf('step = "generator"');
    expect(ragSavePos).toBeGreaterThan(-1);
    expect(generatorCallPos).toBeGreaterThan(-1);
    expect(ragSavePos).toBeLessThan(generatorCallPos);
  });

  it("truncation is checked AFTER raw save for each agent step", () => {
    // generator: raw save ก่อน truncation check
    const contentRawSave = agentsSource.indexOf("_raw_text: contentJson");
    const contentTruncCheck = agentsSource.indexOf("generatorResult.truncated");
    expect(contentRawSave).toBeGreaterThan(-1);
    expect(contentTruncCheck).toBeGreaterThan(-1);
    expect(contentRawSave).toBeLessThan(contentTruncCheck);

    // media: raw save ก่อน truncation check
    const mediaRawSave = agentsSource.indexOf("_raw_text: mediaJson");
    const mediaTruncCheck = agentsSource.indexOf("mediaResult.truncated");
    expect(mediaRawSave).toBeGreaterThan(-1);
    expect(mediaTruncCheck).toBeGreaterThan(-1);
    expect(mediaRawSave).toBeLessThan(mediaTruncCheck);
  });

  it("RAG response is preserved in final raw_content_json (not overwritten)", () => {
    // เมื่อ parse content สำเร็จ _rag_text ต้องยังอยู่
    expect(agentsSource).toContain("{ ...content, _rag_text: indicatorsJson }");
  });
});

describe("agents.ts — partial upload handling", () => {
  it("destructures uploadFiles result as { urls, errors }", () => {
    expect(agentsSource).toContain("const { urls: fileUrls, errors: uploadErrors } = await uploadFiles");
  });

  it("sets status to 'partial' when some uploads fail", () => {
    expect(agentsSource).toContain('status: isPartial ? "partial" : "done"');
  });

  it("includes upload error details in job error field", () => {
    expect(agentsSource).toContain("[upload] บางไฟล์ upload ไม่สำเร็จ");
  });
});
