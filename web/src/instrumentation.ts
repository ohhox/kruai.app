export async function register() {
  // pg-boss ใช้ native pg module — ทำงานได้เฉพาะ Node.js runtime (ไม่ใช่ Edge)
  // และเฉพาะเมื่อมี DATABASE_URL (ไม่เริ่มตอน build)
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.DATABASE_URL) {
    const { startWorker, startStaleCron, getBoss } = await import("./lib/queue");
    try {
      await startWorker();
      await startStaleCron();

      // Graceful shutdown — ปล่อย pg-boss connections เมื่อ process จะหยุด
      process.on("SIGTERM", async () => {
        console.log("[instrumentation] SIGTERM received, stopping pg-boss...");
        try {
          await getBoss().stop({ graceful: true, timeout: 10000 });
        } catch (err) {
          console.error("[instrumentation] pg-boss stop error:", err);
        }
      });
    } catch (err) {
      console.error("[instrumentation] Failed to start pg-boss:", err);
    }
  }
}
