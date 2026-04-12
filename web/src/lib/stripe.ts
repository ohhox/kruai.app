import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("Missing STRIPE_SECRET_KEY");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Stripe Price IDs (ตั้งค่าใน Stripe Dashboard)
export const PRICE_IDS = {
  pro: process.env.STRIPE_PRO_PRICE_ID || "",
  school: process.env.STRIPE_SCHOOL_PRICE_ID || "",
};
