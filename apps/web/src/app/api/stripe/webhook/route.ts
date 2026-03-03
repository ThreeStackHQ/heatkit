import { NextRequest, NextResponse } from "next/server"
import { stripe } from "@/lib/stripe"
import { db, subscriptions } from "@heatkit/db"
import { eq } from "drizzle-orm"
import type Stripe from "stripe"

export const dynamic = "force-dynamic"

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get("stripe-signature")

  if (!sig) {
    return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    console.error("[stripe/webhook] signature verification failed:", err)
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription
        const userId = sub.metadata?.["userId"] ?? sub.customer as string

        const tier = resolveTier(sub)
        const periodEnd = new Date((sub.current_period_end ?? 0) * 1000)

        await db
          .update(subscriptions)
          .set({
            tier,
            stripeSubscriptionId: sub.id,
            status: sub.status as "active" | "canceled" | "trialing" | "past_due",
            currentPeriodEnd: periodEnd,
          })
          .where(eq(subscriptions.userId, userId))
        break
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription
        const userId = sub.metadata?.["userId"] ?? sub.customer as string

        await db
          .update(subscriptions)
          .set({
            tier: "free",
            status: "canceled",
            stripeSubscriptionId: null,
          })
          .where(eq(subscriptions.userId, userId))
        break
      }
    }
  } catch (err) {
    console.error("[stripe/webhook] processing error:", err)
    return NextResponse.json({ error: "Processing failed" }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}

function resolveTier(sub: Stripe.Subscription): "free" | "pro" | "business" {
  const priceId = sub.items.data[0]?.price.id ?? ""
  const proPriceId = process.env.STRIPE_PRICE_PRO ?? ""
  const bizPriceId = process.env.STRIPE_PRICE_BUSINESS ?? ""
  if (priceId === proPriceId) return "pro"
  if (priceId === bizPriceId) return "business"
  return "free"
}
