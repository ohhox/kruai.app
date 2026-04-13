import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

describe("getStripe runtime guard", () => {
  const originalEnv = process.env.STRIPE_SECRET_KEY;

  beforeEach(() => {
    // Clear module cache so stripe.ts re-evaluates
    vi.resetModules();
  });

  afterEach(() => {
    if (originalEnv !== undefined) {
      process.env.STRIPE_SECRET_KEY = originalEnv;
    } else {
      delete process.env.STRIPE_SECRET_KEY;
    }
  });

  it("throws when STRIPE_SECRET_KEY is not set", async () => {
    delete process.env.STRIPE_SECRET_KEY;
    const { getStripe } = await import("../stripe");
    expect(() => getStripe()).toThrow("Missing STRIPE_SECRET_KEY");
  });

  it("returns a Stripe instance when STRIPE_SECRET_KEY is set", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_fake_key_for_testing";
    const { getStripe } = await import("../stripe");
    const stripe = getStripe();
    expect(stripe).toBeDefined();
  });
});
