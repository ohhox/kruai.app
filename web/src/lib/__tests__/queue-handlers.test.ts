import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Mock dependencies ──

// Mock processJob
const mockProcessJob = vi.fn().mockResolvedValue(undefined);
vi.mock("../agents", () => ({
  processJob: (...args: unknown[]) => mockProcessJob(...args),
}));

// Mock supabase with chainable query builder
let staleJobsResult: { data: { id: string }[] | null } = { data: [] };
const mockUpdateEq = vi.fn().mockResolvedValue({ error: null });
const mockUpdate = vi.fn().mockReturnValue({ eq: mockUpdateEq });

// Build a chainable select mock
function createSelectChain() {
  const chain = {
    eq: vi.fn(),
    lt: vi.fn(),
  };
  // .select("id") → returns chain with .eq()
  // .eq("status", "processing") → returns chain with .lt()
  // .lt("updated_at", ...) → returns promise with data
  chain.lt.mockImplementation(() => Promise.resolve(staleJobsResult));
  chain.eq.mockImplementation((_col: string, _val: unknown) => {
    // First .eq returns object with second .eq (or .lt)
    // Supabase chaining: each filter returns a new builder
    return {
      lt: chain.lt,
      eq: chain.eq,
    };
  });
  return chain;
}

const selectChain = createSelectChain();
const mockSelect = vi.fn().mockReturnValue({ eq: selectChain.eq });

const mockFrom = vi.fn().mockImplementation(() => ({
  select: mockSelect,
  update: mockUpdate,
}));

vi.mock("../supabase", () => ({
  supabase: { from: mockFrom },
}));

// Mock sendAlert
const mockSendAlert = vi.fn();
vi.mock("../alerts", () => ({
  sendAlert: (...args: unknown[]) => mockSendAlert(...args),
}));

// Mock pg-boss
vi.mock("pg-boss", () => ({
  PgBoss: class MockPgBoss {
    send = vi.fn();
    start = vi.fn();
    work = vi.fn();
    schedule = vi.fn();
  },
}));

import { handleGenerateJobs, handleStaleJobRecovery } from "../queue";
import type { GenerateJobData, QueueJob } from "../queue";

function makeJob(data: GenerateJobData): QueueJob<GenerateJobData> {
  return {
    id: `pgboss-${data.jobId}`,
    name: "generate-job",
    data,
    expireInSeconds: 900,
    heartbeatSeconds: null,
    signal: new AbortController().signal,
  };
}

describe("handleGenerateJobs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls processJob with correct jobId and input", async () => {
    const jobs = [makeJob({ jobId: "kruai-1", subject: "คณิตศาสตร์", grade: "ม.1", unit: "หน่วย 1" })];
    await handleGenerateJobs(jobs);

    expect(mockProcessJob).toHaveBeenCalledOnce();
    expect(mockProcessJob).toHaveBeenCalledWith("kruai-1", {
      subject: "คณิตศาสตร์",
      grade: "ม.1",
      unit: "หน่วย 1",
    });
  });

  it("processes multiple jobs in order", async () => {
    const order: string[] = [];
    mockProcessJob.mockImplementation(async (id: string) => { order.push(id); });

    const jobs = [
      makeJob({ jobId: "j1", subject: "s", grade: "g", unit: "u" }),
      makeJob({ jobId: "j2", subject: "s", grade: "g", unit: "u" }),
    ];
    await handleGenerateJobs(jobs);

    expect(order).toEqual(["j1", "j2"]);
  });

  it("propagates processJob error so pg-boss can retry", async () => {
    mockProcessJob.mockRejectedValueOnce(new Error("pipeline boom"));

    const jobs = [makeJob({ jobId: "fail", subject: "s", grade: "g", unit: "u" })];
    await expect(handleGenerateJobs(jobs)).rejects.toThrow("pipeline boom");
  });

  it("handles empty job array without error", async () => {
    await handleGenerateJobs([]);
    expect(mockProcessJob).not.toHaveBeenCalled();
  });
});

describe("handleStaleJobRecovery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    staleJobsResult = { data: [] };
    mockUpdate.mockReturnValue({ eq: mockUpdateEq });
  });

  it("does nothing when no stale jobs found", async () => {
    staleJobsResult = { data: [] };
    await handleStaleJobRecovery();

    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockSendAlert).not.toHaveBeenCalled();
  });

  it("does nothing when data is null", async () => {
    staleJobsResult = { data: null };
    await handleStaleJobRecovery();

    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockSendAlert).not.toHaveBeenCalled();
  });

  it("marks each stale job as failed with recovery message", async () => {
    staleJobsResult = { data: [{ id: "stale-1" }, { id: "stale-2" }] };
    await handleStaleJobRecovery();

    expect(mockUpdate).toHaveBeenCalledTimes(2);
    expect(mockUpdate).toHaveBeenCalledWith({
      status: "failed",
      error: "[stale_job_recovered] Job ค้างเกิน 20 นาที — ถูก recover อัตโนมัติ",
    });
    expect(mockUpdateEq).toHaveBeenCalledWith("id", "stale-1");
    expect(mockUpdateEq).toHaveBeenCalledWith("id", "stale-2");
  });

  it("sends Discord alert for each stale job", async () => {
    staleJobsResult = { data: [{ id: "alert-job" }] };
    await handleStaleJobRecovery();

    expect(mockSendAlert).toHaveBeenCalledOnce();
    expect(mockSendAlert).toHaveBeenCalledWith({
      type: "job_stuck",
      severity: "warning",
      message: expect.stringContaining("alert-job"),
      metadata: { job_id: "alert-job" },
    });
  });

  it("queries jobs with status=processing", async () => {
    staleJobsResult = { data: [] };
    await handleStaleJobRecovery();

    expect(mockFrom).toHaveBeenCalledWith("jobs");
    expect(mockSelect).toHaveBeenCalledWith("id");
    expect(selectChain.eq).toHaveBeenCalledWith("status", "processing");
  });

  it("uses 20-minute threshold for stale detection (allows pg-boss retry cycle)", async () => {
    staleJobsResult = { data: [] };
    const before = Date.now();
    await handleStaleJobRecovery();

    // .lt("updated_at", timestamp) — arg[0] = column, arg[1] = value
    const ltCalls = selectChain.lt.mock.calls;
    expect(ltCalls.length).toBeGreaterThan(0);
    expect(ltCalls[0][0]).toBe("updated_at");
    const timestamp = ltCalls[0][1];
    const ts = new Date(timestamp).getTime();
    const twentyMin = 20 * 60 * 1000;
    expect(ts).toBeGreaterThanOrEqual(before - twentyMin - 2000);
    expect(ts).toBeLessThanOrEqual(before - twentyMin + 2000);
  });
});
