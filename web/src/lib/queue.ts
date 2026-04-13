import { PgBoss } from "pg-boss";

const QUEUE_NAME = "generate-job";

// Singleton pg-boss instance
let boss: PgBoss | null = null;

/**
 * Get or create pg-boss instance
 * ต้องมี DATABASE_URL env var (e.g. postgres://postgres:password@db:5432/postgres)
 */
export function getBoss(): PgBoss {
  if (!boss) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("Missing DATABASE_URL environment variable for pg-boss");
    }
    boss = new PgBoss({ connectionString });
  }
  return boss;
}

export interface GenerateJobData {
  jobId: string;
  subject: string;
  grade: string;
  unit: string;
}

// Local type แทน import จาก pg-boss/dist/types (internal path ที่อาจเปลี่ยน)
export interface QueueJob<T> {
  id: string;
  name: string;
  data: T;
  expireInSeconds: number;
  heartbeatSeconds: number | null;
  signal: AbortSignal;
}

/**
 * Enqueue a generate job — แทน fire-and-forget processJob()
 * pg-boss จะเก็บ job ใน DB และ worker จะหยิบไป process
 */
export async function enqueueGenerateJob(data: GenerateJobData): Promise<string | null> {
  const b = getBoss();
  const id = await b.send(QUEUE_NAME, data, {
    retryLimit: 3,
    retryDelay: 30,              // รอ 30 วินาทีก่อน retry
    expireInSeconds: 15 * 60,    // timeout 15 นาที
  });
  return id;
}

/**
 * Worker handler — เรียก processJob() สำหรับแต่ละ job
 * Export เพื่อให้ test ได้
 *
 * Note: work() ถูกตั้ง batchSize: 1 เพื่อให้ pg-boss ส่งทีละ job
 * ถ้า processJob throw → pg-boss retry เฉพาะ job นั้น ไม่กระทบ job อื่น
 */
export async function handleGenerateJobs(jobs: QueueJob<GenerateJobData>[]): Promise<void> {
  for (const job of jobs) {
    const { jobId, subject, grade, unit } = job.data;
    console.log(`[queue] Processing job ${jobId}`);

    // Dynamic import เพื่อหลีกเลี่ยง circular dependency (agents → export → resvg)
    const { processJob } = await import("./agents");
    await processJob(jobId, { subject, grade, unit });
  }
}

/**
 * Stale job recovery handler
 * หา jobs ที่ status=processing + updated_at > 20 นาทีแล้ว → mark failed + alert
 *
 * ใช้ 20 นาที (ไม่ใช่ 10) เพื่อไม่ conflict กับ pg-boss retry:
 * pg-boss lifecycle = expireInSeconds(15min) + retryDelay(30s) * retryLimit(3) ≈ 16.5 min
 * 20 นาที > 16.5 นาที → stale cron จะ recover เฉพาะ jobs ที่ pg-boss ไม่สามารถ handle ได้แล้ว
 */
export async function handleStaleJobRecovery(): Promise<void> {
  console.log("[cron] Running stale job recovery");
  const { supabase } = await import("./supabase");
  const { sendAlert } = await import("./alerts");

  const twentyMinutesAgo = new Date(Date.now() - 20 * 60 * 1000).toISOString();

  const { data: staleJobs } = await supabase
    .from("jobs")
    .select("id")
    .eq("status", "processing")
    .lt("updated_at", twentyMinutesAgo);

  if (!staleJobs || staleJobs.length === 0) return;

  console.log(`[cron] Found ${staleJobs.length} stale jobs`);

  for (const job of staleJobs) {
    await supabase
      .from("jobs")
      .update({
        status: "failed",
        error: "[stale_job_recovered] Job ค้างเกิน 20 นาที — ถูก recover อัตโนมัติ",
      })
      .eq("id", job.id);

    sendAlert({
      type: "job_stuck",
      severity: "warning",
      message: `Job ${job.id} ค้างเกิน 20 นาที — ถูก recover อัตโนมัติ`,
      metadata: { job_id: job.id },
    });
  }
}

/**
 * Register worker — เรียกจาก instrumentation.ts ตอน server start
 */
export async function startWorker(): Promise<void> {
  const b = getBoss();
  await b.start();
  console.log("[queue] pg-boss started");

  // batchSize: 1 เพื่อป้องกัน retry ซ้ำ — ถ้า job พัง pg-boss retry เฉพาะ job นั้น
  await b.work<GenerateJobData>(
    QUEUE_NAME,
    { localConcurrency: 1, batchSize: 1 },
    handleGenerateJobs
  );

  console.log(`[queue] Worker registered for "${QUEUE_NAME}"`);
}

/**
 * Schedule stale job recovery cron — ทุก 5 นาที
 */
export async function startStaleCron(): Promise<void> {
  const b = getBoss();
  const CRON_NAME = "stale-job-recovery";

  await b.schedule(CRON_NAME, "*/5 * * * *", {}, {});
  await b.work(CRON_NAME, handleStaleJobRecovery);

  console.log("[cron] Stale job recovery cron scheduled (every 5 min)");
}

export { QUEUE_NAME };
