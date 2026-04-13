import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock supabase before importing alerts
vi.mock("../supabase", () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: vi.fn().mockResolvedValue({ error: null }),
    })),
  },
}));

// Mock global fetch
const mockFetch = vi.fn().mockResolvedValue({ ok: true });
vi.stubGlobal("fetch", mockFetch);

import { sendAlert, type AlertOptions } from "../alerts";
import { supabase } from "../supabase";

describe("sendAlert", () => {
  const originalWebhookUrl = process.env.DISCORD_WEBHOOK_URL;
  const originalNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    vi.clearAllMocks();
    // Reset mock chain
    (supabase.from as ReturnType<typeof vi.fn>).mockReturnValue({
      insert: vi.fn().mockResolvedValue({ error: null }),
    });
  });

  afterEach(() => {
    if (originalWebhookUrl !== undefined) {
      process.env.DISCORD_WEBHOOK_URL = originalWebhookUrl;
    } else {
      delete process.env.DISCORD_WEBHOOK_URL;
    }
    if (originalNodeEnv !== undefined) {
      process.env.NODE_ENV = originalNodeEnv;
    } else {
      delete process.env.NODE_ENV;
    }
  });

  it("inserts event into system_events table", async () => {
    delete process.env.DISCORD_WEBHOOK_URL;
    const mockInsert = vi.fn().mockResolvedValue({ error: null });
    (supabase.from as ReturnType<typeof vi.fn>).mockReturnValue({
      insert: mockInsert,
    });

    const options: AlertOptions = {
      type: "pipeline_error",
      severity: "critical",
      message: "Test error",
      metadata: { job_id: "abc-123" },
    };

    await sendAlert(options);

    expect(supabase.from).toHaveBeenCalledWith("system_events");
    expect(mockInsert).toHaveBeenCalledWith({
      type: "pipeline_error",
      severity: "critical",
      message: "Test error",
      metadata: { job_id: "abc-123" },
    });
  });

  it("does not call Discord webhook when DISCORD_WEBHOOK_URL is not set", async () => {
    delete process.env.DISCORD_WEBHOOK_URL;

    await sendAlert({
      type: "api_error",
      severity: "warning",
      message: "No webhook URL",
    });

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("sends Discord webhook when DISCORD_WEBHOOK_URL is set", async () => {
    process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/test";

    await sendAlert({
      type: "pipeline_error",
      severity: "critical",
      message: "Pipeline failed",
      metadata: { job_id: "job-1", stack: "Error: something\n  at foo.ts:10" },
    });

    expect(mockFetch).toHaveBeenCalledWith(
      "https://discord.com/api/webhooks/test",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
    );

    // Verify embed payload structure
    const callBody = JSON.parse(
      (mockFetch.mock.calls[0][1] as { body: string }).body
    );
    expect(callBody.embeds).toHaveLength(1);
    expect(callBody.embeds[0].title).toContain("CRITICAL");
    expect(callBody.embeds[0].title).toContain("pipeline_error");
    expect(callBody.embeds[0].description).toBe("Pipeline failed");
    expect(callBody.embeds[0].color).toBe(0xff0000); // red for critical
  });

  it("includes job_id field in Discord embed when present", async () => {
    process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/test";

    await sendAlert({
      type: "pipeline_error",
      severity: "warning",
      message: "Partial upload",
      metadata: { job_id: "job-xyz" },
    });

    const callBody = JSON.parse(
      (mockFetch.mock.calls[0][1] as { body: string }).body
    );
    const fields = callBody.embeds[0].fields;
    const jobField = fields.find(
      (f: { name: string }) => f.name === "Job ID"
    );
    expect(jobField).toBeDefined();
    expect(jobField.value).toBe("job-xyz");
  });

  it("truncates stack trace to 900 characters in Discord embed", async () => {
    process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/test";
    const longStack = "x".repeat(2000);

    await sendAlert({
      type: "api_error",
      severity: "critical",
      message: "Big error",
      metadata: { stack: longStack },
    });

    const callBody = JSON.parse(
      (mockFetch.mock.calls[0][1] as { body: string }).body
    );
    const stackField = callBody.embeds[0].fields.find(
      (f: { name: string }) => f.name === "Stack Trace"
    );
    expect(stackField).toBeDefined();
    // 900 chars of stack + code fence markers
    expect(stackField.value.length).toBeLessThan(920);
  });

  it("does not throw when DB insert fails", async () => {
    delete process.env.DISCORD_WEBHOOK_URL;
    (supabase.from as ReturnType<typeof vi.fn>).mockReturnValue({
      insert: vi.fn().mockRejectedValue(new Error("DB down")),
    });

    // Should not throw
    await expect(
      sendAlert({
        type: "api_error",
        severity: "critical",
        message: "Test",
      })
    ).resolves.toBeUndefined();
  });

  it("does not throw when Discord webhook fails", async () => {
    process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/test";
    mockFetch.mockRejectedValueOnce(new Error("Network error"));

    // Should not throw — fire-and-forget
    await expect(
      sendAlert({
        type: "stripe_error",
        severity: "warning",
        message: "Webhook down",
      })
    ).resolves.toBeUndefined();
  });

  it("defaults metadata to empty object when not provided", async () => {
    delete process.env.DISCORD_WEBHOOK_URL;
    const mockInsert = vi.fn().mockResolvedValue({ error: null });
    (supabase.from as ReturnType<typeof vi.fn>).mockReturnValue({
      insert: mockInsert,
    });

    await sendAlert({
      type: "job_stuck",
      severity: "info",
      message: "No metadata",
    });

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: {} })
    );
  });

  it("uses correct severity colors for Discord embed", async () => {
    process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/test";

    // Warning = orange (0xffa500)
    await sendAlert({
      type: "stripe_error",
      severity: "warning",
      message: "Payment failed",
    });

    const callBody = JSON.parse(
      (mockFetch.mock.calls[0][1] as { body: string }).body
    );
    expect(callBody.embeds[0].color).toBe(0xffa500);
  });
});
