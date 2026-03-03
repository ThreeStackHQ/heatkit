import Stripe from "stripe"

declare global {
  // eslint-disable-next-line no-var
  var __stripe: Stripe | undefined
}

function createStripe() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set")
  return new Stripe(key, { apiVersion: "2024-04-10" })
}

export const stripe = globalThis.__stripe ?? createStripe()

if (process.env.NODE_ENV !== "production") {
  globalThis.__stripe = stripe
}
