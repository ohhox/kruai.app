import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";
import { getStripe, PRICE_IDS } from "@/lib/stripe";
import { supabase } from "@/lib/supabase";
import { stripeLimiter, checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const user = await requireAuth();

    // Rate limit — ป้องกัน payment spam
    const { response: rateLimited } = await checkRateLimit(
      stripeLimiter, 20, req, "คำขอมากเกินไป กรุณารอ {retryAfter}", user.id
    );
    if (rateLimited) return rateLimited;
    const body = await req.json();
    const plan = body.plan as "pro" | "school";

    if (!plan || !PRICE_IDS[plan]) {
      return NextResponse.json(
        { error: "แผนไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    // สร้างหรือดึง Stripe customer
    let customerId = user.stripe_customer_id;
    if (!customerId) {
      const customer = await getStripe().customers.create({
        email: user.email,
        name: user.name || undefined,
        metadata: { auth_id: user.auth_id, user_id: user.id },
      });
      customerId = customer.id;

      await supabase
        .from("users")
        .update({ stripe_customer_id: customerId })
        .eq("id", user.id);
    }

    // สร้าง Checkout Session
    const session = await getStripe().checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: PRICE_IDS[plan], quantity: 1 }],
      success_url: `${req.headers.get("origin")}/dashboard?upgrade=success`,
      cancel_url: `${req.headers.get("origin")}/pricing`,
      metadata: { user_id: user.id, plan },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode }
      );
    }
    console.error("Stripe checkout error:", err);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาด" },
      { status: 500 }
    );
  }
}
