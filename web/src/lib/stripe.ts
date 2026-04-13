import Stripe from "stripe";

// Lazy singleton: สร้าง Stripe client ตอน runtime เท่านั้น (ไม่ใช่ตอน build)
let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("Missing STRIPE_SECRET_KEY environment variable");
  }
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return _stripe;
}

export const PRICE_IDS = {
  pro: process.env.STRIPE_PRO_PRICE_ID || "",
  school: process.env.STRIPE_SCHOOL_PRICE_ID || "",
};
