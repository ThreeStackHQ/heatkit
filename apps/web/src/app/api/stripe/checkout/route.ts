import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { stripe } from "@/lib/stripe"
import { requireAuth } from "@/lib/auth-helpers"
import { db, users, subscriptions } from "@heatkit/db"
import { eq } from "drizzle-orm"

export const dynamic = "force-dynamic"

const CheckoutSchema = z.object({
  priceId: z.string(),
})

export async function POST(req: NextRequest) {
  try {
    const { userId, email } = await requireAuth()

    const body = await req.json() as unknown
    const { priceId } = CheckoutSchema.parse(body)

    // Get or create Stripe customer
    const sub = await db
      .select({ stripeCustomerId: subscriptions.stripeCustomerId })
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1)
      .then((rows) => rows[0])

    let customerId = sub?.stripeCustomerId ?? null

    if (!customerId) {
      const customer = await stripe.customers.create({
        email,
        metadata: { userId },
      })
      customerId = customer.id

      await db
        .update(subscriptions)
        .set({ stripeCustomerId: customerId })
        .where(eq(subscriptions.userId, userId))
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "subscription",
      success_url: `${process.env.NEXTAUTH_URL}/dashboard?upgrade=success`,
      cancel_url: `${process.env.NEXTAUTH_URL}/dashboard/billing`,
      metadata: { userId },
    })

    return NextResponse.json({ url: session.url })

  } catch (err) {
    if (err instanceof Error && err.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 })
    }
    console.error("[stripe/checkout] error:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
