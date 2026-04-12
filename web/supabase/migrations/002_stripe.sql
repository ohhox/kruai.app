-- เพิ่ม Stripe fields ใน users
ALTER TABLE users
  ADD COLUMN stripe_customer_id TEXT UNIQUE,
  ADD COLUMN stripe_subscription_id TEXT;
