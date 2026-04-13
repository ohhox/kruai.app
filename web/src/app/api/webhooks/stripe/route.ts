import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { supabase } from "@/lib/supabase";
import { sendAlert } from "@/lib/alerts";

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
  if (!WEBHOOK_SECRET) {
    return new Response("Missing STRIPE_WEBHOOK_SECRET", { status: 500 });
  }

  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return new Response("Missing stripe-signature", { status: 400 });
  }

  let event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, WEBHOOK_SECRET);
  } catch (err) {
    sendAlert({
      type: "stripe_error",
      severity: "critical",
      message: "Invalid Stripe webhook signature",
      metadata: { error: err instanceof Error ? err.message : "unknown" },
    });
    return new Response("Invalid webhook signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      const userId = session.metadata?.user_id;
      const plan = session.metadata?.plan || "pro";

      if (userId && session.subscription) {
        await supabase
          .from("users")
          .update({
            plan,
            stripe_customer_id: session.customer as string,
            stripe_subscription_id: session.subscription as string,
          })
          .eq("id", userId);
      }
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object;
      const customerId = subscription.customer as string;

      // Downgrade กลับเป็น free
      await supabase
        .from("users")
        .update({
          plan: "free",
          stripe_subscription_id: null,
        })
        .eq("stripe_customer_id", customerId);
      break;
    }

    case "customer.subscription.updated": {
      const subscription = event.data.object;
      const customerId = subscription.customer as string;

      if (subscription.status === "active") {
        // Sync plan — ตรวจสอบว่า price ตรงกับ plan ไหน
        // สำหรับ MVP: ถ้า active ก็ถือว่ายัง pro อยู่
      } else if (
        subscription.status === "canceled" ||
        subscription.status === "unpaid"
      ) {
        await supabase
          .from("users")
          .update({ plan: "free", stripe_subscription_id: null })
          .eq("stripe_customer_id", customerId);
      }
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object;
      console.warn("Payment failed for customer:", invoice.customer);
      sendAlert({
        type: "stripe_error",
        severity: "warning",
        message: `Payment failed for customer: ${invoice.customer}`,
        metadata: { customer_id: invoice.customer, invoice_id: invoice.id },
      });
      break;
    }
  }

  return NextResponse.json({ received: true });
}
