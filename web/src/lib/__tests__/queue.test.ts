import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock pg-boss as a class
const mockSend = vi.fn().mockResolvedValue("pg-boss-job-id");
const mockStart = vi.fn().mockResolvedValue(undefined);
const mockWork = vi.fn().mockResolvedValue("worker-id");
const mockSchedule = vi.fn().mockResolvedValue(undefined);

vi.mock("pg-boss", () => ({
  PgBoss: class MockPgBoss {
    send = mockSend;
    start = mockStart;
    work = mockWork;
    schedule = mockSchedule;
  },
}));

describe("queue module", () => {
  const originalDbUrl = process.env.DATABASE_URL;

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
  });

  afterEach(() => {
    if (originalDbUrl !== undefined) {
      process.env.DATABASE_URL = originalDbUrl;
    } else {
      delete process.env.DATABASE_URL;
    }
  });

  it("getBoss throws when DATABASE_URL is not set", async () => {
    delete process.env.DATABASE_URL;
    const { getBoss } = await import("../queue");
    expect(() => getBoss()).toThrow("Missing DATABASE_URL");
  });

  it("getBoss returns PgBoss instance when DATABASE_URL is set", async () => {
    const { getBoss } = await import("../queue");
    const boss = getBoss();
    expect(boss).toBeDefined();
    expect(boss.send).toBeDefined();
  });

  it("enqueueGenerateJob calls send with correct queue name and options", async () => {
    const { enqueueGenerateJob } = await import("../queue");
    const data = {
      jobId: "test-job-1",
      subject: "คณิตศาสตร์",
      grade: "ม.1",
      unit: "หน่วยที่ 1",
    };

    const id = await enqueueGenerateJob(data);

    expect(id).toBe("pg-boss-job-id");
    expect(mockSend).toHaveBeenCalledWith("generate-job", data, {
      retryLimit: 3,
      retryDelay: 30,
      expireInSeconds: 900,
    });
  });

  it("startWorker calls start() then work() with batchSize 1", async () => {
    const { startWorker } = await import("../queue");
    await startWorker();

    expect(mockStart).toHaveBeenCalledOnce();
    expect(mockWork).toHaveBeenCalledWith(
      "generate-job",
      { localConcurrency: 1, batchSize: 1 },
      expect.any(Function)
    );
  });

  it("startStaleCron schedules a cron and registers a worker", async () => {
    const { startStaleCron } = await import("../queue");
    await startStaleCron();

    expect(mockSchedule).toHaveBeenCalledWith(
      "stale-job-recovery",
      "*/5 * * * *",
      {},
      {}
    );
    expect(mockWork).toHaveBeenCalledWith(
      "stale-job-recovery",
      expect.any(Function)
    );
  });

  it("enqueue retryLimit is 3 and expireInSeconds is 15 minutes", async () => {
    const { enqueueGenerateJob } = await import("../queue");
    await enqueueGenerateJob({
      jobId: "j1",
      subject: "s",
      grade: "g",
      unit: "u",
    });

    const options = mockSend.mock.calls[0][2];
    expect(options.retryLimit).toBe(3);
    expect(options.expireInSeconds).toBe(15 * 60);
    expect(options.retryDelay).toBe(30);
  });
});
