import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
} from "docx";
import PptxGenJS from "pptxgenjs";
import { PDFDocument, rgb, type PDFFont } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import React from "react";
import { readFile } from "fs/promises";
import { join } from "path";
import { supabase } from "./supabase";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyJson = any;

export interface GeneratedFiles {
  docx?: Buffer;
  pptx?: Buffer;
  pdfWorksheet?: Buffer;
  pdfQuiz?: Buffer;
  pngInfographic?: Buffer;
}

export interface FileUrls {
  docx?: string;
  pptx?: string;
  pdfWorksheet?: string;
  pdfQuiz?: string;
  pngInfographic?: string;
}

// ============================================================
// Thai font loader for PDF
// ============================================================

async function embedThaiFonts(pdfDoc: PDFDocument): Promise<{ font: PDFFont; boldFont: PDFFont }> {
  pdfDoc.registerFontkit(fontkit);

  const fontsDir = join(process.cwd(), "src", "fonts");
  const [regularBytes, boldBytes] = await Promise.all([
    readFile(join(fontsDir, "Sarabun-Regular.ttf")),
    readFile(join(fontsDir, "Sarabun-Bold.ttf")),
  ]);

  const font = await pdfDoc.embedFont(regularBytes, { subset: true });
  const boldFont = await pdfDoc.embedFont(boldBytes, { subset: true });

  return { font, boldFont };
}

// ============================================================
// Main entry point
// ============================================================

export async function generateAllFiles(input: {
  content: AnyJson;
  media: AnyJson;
  subject: string;
  grade: string;
  unit: string;
}): Promise<GeneratedFiles> {
  const [docx, pptx, pdfWorksheet, pdfQuiz, pngInfographic] = await Promise.all([
    generateDocx(input.content),
    generatePptx(input.content),
    generateWorksheetPdf(input.media),
    generateQuizPdf(input.media),
    generateInfographicPng(input.content),
  ]);

  return { docx, pptx, pdfWorksheet, pdfQuiz, pngInfographic };
}

// ============================================================
// DOCX — แผนการสอน
// ============================================================

async function generateDocx(content: AnyJson): Promise<Buffer> {
  const lp = content.lessonPlan;

  const children: (Paragraph | Table)[] = [];

  // Title
  children.push(
    new Paragraph({
      text: "แผนการจัดการเรียนรู้",
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
    })
  );

  children.push(
    new Paragraph({
      text: lp.title || lp.unit || "",
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
    })
  );

  // Info table
  const infoRows = [
    ["วิชา", lp.subject || ""],
    ["ระดับชั้น", lp.grade || ""],
    ["หน่วยการเรียนรู้", lp.unit || ""],
    ["เวลา", lp.duration || ""],
  ];

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: infoRows.map(
        ([label, value]) =>
          new TableRow({
            children: [
              new TableCell({
                width: { size: 30, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: label, bold: true })],
                  }),
                ],
                borders: cellBorders(),
              }),
              new TableCell({
                width: { size: 70, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ text: value })],
                borders: cellBorders(),
              }),
            ],
          })
      ),
    })
  );

  children.push(new Paragraph({ text: "" }));

  // มาตรฐาน/ตัวชี้วัด
  if (lp.standards?.length) {
    children.push(heading2("มาตรฐาน/ตัวชี้วัด"));
    for (const s of lp.standards) {
      children.push(bullet(s));
    }
  }

  // จุดประสงค์การเรียนรู้
  if (lp.objectives?.length) {
    children.push(heading2("จุดประสงค์การเรียนรู้"));
    for (const o of lp.objectives) {
      children.push(bullet(o));
    }
  }

  // สาระสำคัญ
  if (lp.content) {
    children.push(heading2("สาระสำคัญ"));
    children.push(new Paragraph({ text: lp.content }));
  }

  // กิจกรรมการเรียนรู้
  if (lp.activities) {
    children.push(heading2("กิจกรรมการเรียนรู้"));

    const phases = [
      { key: "introduction", label: "ขั้นนำ" },
      { key: "instruction", label: "ขั้นสอน" },
      { key: "practice", label: "ขั้นฝึกหัด/ปฏิบัติ" },
      { key: "conclusion", label: "ขั้นสรุป" },
    ];

    for (const { key, label } of phases) {
      const phase = lp.activities[key];
      if (phase) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${label}`, bold: true }),
              new TextRun({ text: phase.duration ? ` (${phase.duration})` : "" }),
            ],
            spacing: { before: 200 },
          })
        );
        if (phase.steps) {
          for (const step of phase.steps) {
            children.push(bullet(step));
          }
        }
      }
    }
  }

  // สื่อ/อุปกรณ์
  if (lp.materials?.length) {
    children.push(heading2("สื่อ/อุปกรณ์"));
    for (const m of lp.materials) {
      children.push(bullet(m));
    }
  }

  // การวัดผล
  if (lp.assessment) {
    children.push(heading2("การวัดและประเมินผล"));
    if (lp.assessment.methods) {
      for (const m of lp.assessment.methods) {
        children.push(bullet(m));
      }
    }
    if (lp.assessment.criteria) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: "เกณฑ์:", bold: true })],
          spacing: { before: 100 },
        })
      );
      for (const c of lp.assessment.criteria) {
        children.push(bullet(c));
      }
    }
  }

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            language: { value: "th-TH" },
          },
        },
      },
    },
    sections: [{ children }],
  });

  const buffer = await Packer.toBuffer(doc);
  return Buffer.from(buffer);
}

// ============================================================
// PPTX — สไลด์นำเสนอ
// ============================================================

async function generatePptx(content: AnyJson): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";

  const slides: AnyJson[] = content.slides || [];

  for (const slideData of slides) {
    const slide = pptx.addSlide();

    // Title
    slide.addText(slideData.title || "", {
      x: 0.5,
      y: 0.3,
      w: "90%",
      h: 1,
      fontSize: 28,
      bold: true,
      color: "1a365d",
    });

    // Content bullets
    const contentItems = slideData.content || [];
    if (contentItems.length > 0) {
      slide.addText(
        contentItems.map((item: string) => ({
          text: item,
          options: { fontSize: 18, bullet: true, breakLine: true },
        })),
        {
          x: 0.5,
          y: 1.5,
          w: "90%",
          h: 4,
          color: "333333",
          valign: "top",
        }
      );
    }

    // Speaker notes
    if (slideData.notes) {
      slide.addNotes(slideData.notes);
    }
  }

  const arrayBuffer = (await pptx.write({ outputType: "arraybuffer" })) as ArrayBuffer;
  return Buffer.from(arrayBuffer);
}

// ============================================================
// PDF — ใบงาน (Worksheet)
// ============================================================

async function generateWorksheetPdf(media: AnyJson): Promise<Buffer> {
  const ws = media.worksheet;
  if (!ws) return Buffer.alloc(0);

  const pdfDoc = await PDFDocument.create();
  const { font, boldFont } = await embedThaiFonts(pdfDoc);

  let page = pdfDoc.addPage([595.28, 841.89]); // A4
  let y = 800;
  const margin = 50;
  const maxWidth = 495;

  function addLine(text: string, options?: { bold?: boolean; size?: number }) {
    const size = options?.size || 12;
    const usedFont = options?.bold ? boldFont : font;

    if (y < 60) {
      page = pdfDoc.addPage([595.28, 841.89]);
      y = 800;
    }

    page.drawText(text, {
      x: margin,
      y,
      size,
      font: usedFont,
      color: rgb(0.1, 0.1, 0.1),
      maxWidth,
    });
    y -= size * 1.6;
  }

  // Title
  addLine(ws.title || "ใบงาน", { bold: true, size: 18 });
  y -= 10;
  addLine(`${ws.subject || ""} - ${ws.grade || ""}`, { size: 12 });
  y -= 5;

  if (ws.instructions) {
    addLine(ws.instructions, { size: 11 });
    y -= 10;
  }

  // Sections
  for (const section of ws.sections || []) {
    y -= 10;
    addLine(section.sectionTitle || "", { bold: true, size: 14 });
    if (section.instructions) {
      addLine(section.instructions, { size: 11 });
    }
    y -= 5;

    for (let i = 0; i < (section.items || []).length; i++) {
      const item = section.items[i];
      addLine(`${i + 1}. ${item.question || ""}`, { size: 11 });
      y -= 8;
    }
  }

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

// ============================================================
// PDF — แบบทดสอบ + เฉลย
// ============================================================

async function generateQuizPdf(media: AnyJson): Promise<Buffer> {
  const quiz = media.quiz;
  if (!quiz) return Buffer.alloc(0);

  const pdfDoc = await PDFDocument.create();
  const { font, boldFont } = await embedThaiFonts(pdfDoc);

  let page = pdfDoc.addPage([595.28, 841.89]);
  let y = 800;
  const margin = 50;
  const maxWidth = 495;

  function addLine(text: string, options?: { bold?: boolean; size?: number }) {
    const size = options?.size || 12;
    const usedFont = options?.bold ? boldFont : font;

    if (y < 60) {
      page = pdfDoc.addPage([595.28, 841.89]);
      y = 800;
    }

    page.drawText(text, {
      x: margin,
      y,
      size,
      font: usedFont,
      color: rgb(0.1, 0.1, 0.1),
      maxWidth,
    });
    y -= size * 1.6;
  }

  // Title
  addLine(quiz.title || "แบบทดสอบ", { bold: true, size: 18 });
  y -= 10;
  addLine(
    `${quiz.subject || ""} - ${quiz.grade || ""} | ${quiz.totalScore || ""} points | ${quiz.duration || ""}`,
    { size: 11 }
  );
  y -= 15;

  // Sections (questions)
  let questionNum = 1;
  for (const section of quiz.sections || []) {
    addLine(section.sectionTitle || "", { bold: true, size: 13 });
    y -= 5;

    for (const item of section.items || []) {
      addLine(`${questionNum}. ${item.question || ""}`, { size: 11 });

      if (item.choices) {
        for (const choice of item.choices) {
          addLine(`   ${choice}`, { size: 10 });
        }
      }

      y -= 8;
      questionNum++;
    }
    y -= 10;
  }

  // === Answer Key ===
  page = pdfDoc.addPage([595.28, 841.89]);
  y = 800;

  addLine("เฉลย", { bold: true, size: 18 });
  y -= 15;

  questionNum = 1;
  for (const section of quiz.sections || []) {
    addLine(section.sectionTitle || "", { bold: true, size: 13 });
    y -= 5;

    for (const item of section.items || []) {
      if (item.correctAnswer) {
        addLine(`${questionNum}. ${item.correctAnswer}`, { size: 11 });
        if (item.explanation) {
          addLine(`   ${item.explanation}`, { size: 10 });
        }
      } else if (item.sampleAnswer) {
        addLine(`${questionNum}. ${item.sampleAnswer}`, { size: 11 });
        if (item.rubric) {
          addLine(`   ${item.rubric}`, { size: 10 });
        }
      }
      y -= 5;
      questionNum++;
    }
    y -= 10;
  }

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

// ============================================================
// PNG — Infographic (via satori + resvg)
// ============================================================

async function generateInfographicPng(content: AnyJson): Promise<Buffer> {
  const info = content.infographic;
  if (!info) return Buffer.alloc(0);

  const fontsDir = join(process.cwd(), "src", "fonts");
  const fontData = await readFile(join(fontsDir, "Sarabun-Regular.ttf"));

  // Build React element tree for satori
  const sectionElements = (info.sections || []).map(
    (section: { heading: string; points: string[] }, i: number) =>
      React.createElement(
        "div",
        {
          key: i,
          style: {
            display: "flex",
            flexDirection: "column" as const,
            backgroundColor: i % 2 === 0 ? "#eff6ff" : "#f0fdf4",
            borderRadius: 12,
            padding: "16px 20px",
            marginBottom: 12,
          },
        },
        React.createElement(
          "div",
          {
            style: {
              fontSize: 20,
              fontWeight: 700,
              color: "#1e3a5f",
              marginBottom: 8,
            },
          },
          section.heading || ""
        ),
        ...(section.points || []).map((point: string, j: number) =>
          React.createElement(
            "div",
            {
              key: j,
              style: { fontSize: 16, color: "#374151", marginBottom: 4 },
            },
            `• ${point}`
          )
        )
      )
  );

  const markup = React.createElement(
    "div",
    {
      style: {
        display: "flex",
        flexDirection: "column" as const,
        width: "100%",
        height: "100%",
        backgroundColor: "#ffffff",
        padding: 40,
      },
    },
    React.createElement(
      "div",
      {
        style: {
          fontSize: 32,
          fontWeight: 700,
          color: "#1e40af",
          textAlign: "center" as const,
          marginBottom: 24,
          borderBottom: "3px solid #3b82f6",
          paddingBottom: 16,
        },
      },
      info.title || "สรุปเนื้อหา"
    ),
    ...sectionElements
  );

  const svg = await satori(markup, {
    width: 800,
    height: 1000,
    fonts: [
      {
        name: "Sarabun",
        data: fontData,
        weight: 400,
        style: "normal" as const,
      },
    ],
  });

  const resvg = new Resvg(svg, {
    background: "#ffffff",
    fitTo: { mode: "width" as const, value: 800 },
  });
  const pngData = resvg.render();
  return Buffer.from(pngData.asPng());
}

// ============================================================
// Upload to Supabase Storage
// ============================================================

export interface UploadResult {
  urls: FileUrls;
  errors: string[];
}

export async function uploadFiles(
  storagePath: string,
  files: GeneratedFiles
): Promise<UploadResult> {
  const urls: FileUrls = {};

  const uploads: Array<{
    key: keyof FileUrls;
    data: Buffer;
    filename: string;
    contentType: string;
  }> = [];

  if (files.docx?.length) {
    uploads.push({
      key: "docx",
      data: files.docx,
      filename: "lesson-plan.docx",
      contentType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
  }
  if (files.pptx?.length) {
    uploads.push({
      key: "pptx",
      data: files.pptx,
      filename: "slides.pptx",
      contentType:
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    });
  }
  if (files.pdfWorksheet?.length) {
    uploads.push({
      key: "pdfWorksheet",
      data: files.pdfWorksheet,
      filename: "worksheet.pdf",
      contentType: "application/pdf",
    });
  }
  if (files.pdfQuiz?.length) {
    uploads.push({
      key: "pdfQuiz",
      data: files.pdfQuiz,
      filename: "quiz.pdf",
      contentType: "application/pdf",
    });
  }
  if (files.pngInfographic?.length) {
    uploads.push({
      key: "pngInfographic",
      data: files.pngInfographic,
      filename: "infographic.png",
      contentType: "image/png",
    });
  }

  const errors: string[] = [];

  await Promise.all(
    uploads.map(async ({ key, data, filename, contentType }) => {
      const path = `${storagePath}/${filename}`;
      const { error } = await supabase.storage
        .from("generated-files")
        .upload(path, data, { contentType, upsert: true });

      if (error) {
        console.error(`Upload failed for ${filename}:`, error);
        errors.push(`${filename}: ${error.message}`);
      } else {
        urls[key] = path;
      }
    })
  );

  if (errors.length === uploads.length && uploads.length > 0) {
    throw new Error(`Upload ล้มเหลวทั้งหมด: ${errors.join(", ")}`);
  }

  return { urls, errors };
}

// ============================================================
// Helpers
// ============================================================

function heading2(text: string): Paragraph {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 300, after: 100 },
  });
}

function bullet(text: string): Paragraph {
  return new Paragraph({
    children: [new TextRun({ text: `• ${text}` })],
    spacing: { after: 50 },
  });
}

function cellBorders() {
  const border = {
    style: BorderStyle.SINGLE,
    size: 1,
    color: "999999",
  };
  return { top: border, bottom: border, left: border, right: border };
}
