import { supabase } from "./supabase";

// ประเภท event ที่ระบบ track
export type EventType = "pipeline_error" | "job_stuck" | "stripe_error" | "api_error";
export type Severity = "critical" | "warning" | "info";

export interface AlertOptions {
  type: EventType;
  severity: Severity;
  message: string;
  metadata?: Record<string, unknown>;
}

// สีสำหรับ Discord embed ตาม severity
const SEVERITY_COLORS: Record<Severity, number> = {
  critical: 0xff0000, // แดง
  warning: 0xffa500,  // ส้ม
  info: 0x3498db,     // ฟ้า
};

const SEVERITY_EMOJI: Record<Severity, string> = {
  critical: "🔴",
  warning: "🟡",
  info: "🔵",
};

/**
 * บันทึก event ลง DB + ส่ง Discord webhook (fire-and-forget)
 * ไม่ throw — ถ้า alert ล้มเหลวจะ console.error แต่ไม่กระทบ main flow
 */
export async function sendAlert(options: AlertOptions): Promise<void> {
  const { type, severity, message, metadata = {} } = options;

  // 1. Insert to DB
  try {
    await supabase.from("system_events").insert({
      type,
      severity,
      message,
      metadata,
    });
  } catch (err) {
    console.error("[alert] DB insert failed:", err);
  }

  // 2. Send Discord webhook (fire-and-forget)
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) return;

  try {
    const env = process.env.NODE_ENV === "production" ? "production" : "staging";
    const jobId = metadata.job_id as string | undefined;
    const stack = metadata.stack as string | undefined;

    const fields = [
      { name: "Type", value: type, inline: true },
      { name: "Severity", value: `${SEVERITY_EMOJI[severity]} ${severity.toUpperCase()}`, inline: true },
      { name: "Environment", value: env, inline: true },
    ];

    if (jobId) {
      fields.push({ name: "Job ID", value: jobId, inline: true });
    }

    if (stack) {
      // Discord field value ไม่เกิน 1024 chars
      fields.push({
        name: "Stack Trace",
        value: `\`\`\`\n${stack.slice(0, 900)}\n\`\`\``,
        inline: false,
      });
    }

    const payload = {
      embeds: [
        {
          title: `${SEVERITY_EMOJI[severity]} [${severity.toUpperCase()}] ${type}`,
          description: message.slice(0, 2000),
          color: SEVERITY_COLORS[severity],
          fields,
          timestamp: new Date().toISOString(),
          footer: { text: `KruAI ${env}` },
        },
      ],
    };

    // ไม่ await เพื่อไม่ block main flow — แค่ fire-and-forget
    fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch((err) => {
      console.error("[alert] Discord webhook failed:", err);
    });
  } catch (err) {
    console.error("[alert] Discord payload build failed:", err);
  }
}
