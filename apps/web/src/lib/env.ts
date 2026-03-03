/**
 * env.ts — startup validation for required environment variables
 * SEC-012: Validate all required env vars at import time (fail-fast).
 * Import this at the top of layout.tsx or any server-only entry point.
 */
import { z } from "zod"

const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  NEXTAUTH_URL: z.string().url("NEXTAUTH_URL must be a valid URL"),
  STRIPE_SECRET_KEY: z.string().startsWith("sk_", "STRIPE_SECRET_KEY must start with sk_"),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_", "STRIPE_WEBHOOK_SECRET must start with whsec_"),
  STRIPE_PRICE_PRO: z.string().startsWith("price_", "STRIPE_PRICE_PRO must be a valid Stripe price ID"),
  STRIPE_PRICE_BUSINESS: z.string().startsWith("price_", "STRIPE_PRICE_BUSINESS must be a valid Stripe price ID"),
  RESEND_API_KEY: z.string().startsWith("re_", "RESEND_API_KEY must start with re_"),
  CRON_SECRET: z.string().min(16, "CRON_SECRET must be at least 16 characters"),
})

type Env = z.infer<typeof EnvSchema>

function validateEnv(): Env {
  const result = EnvSchema.safeParse(process.env)
  if (!result.success) {
    const errors = result.error.errors
      .map((e) => `  - ${e.path.join(".")}: ${e.message}`)
      .join("\n")
    throw new Error(`\n\n🔴 Missing or invalid environment variables:\n${errors}\n\nSee apps/web/.env.example for required variables.\n`)
  }
  return result.data
}

// Validate at module load time (server-side only)
export const env: Env = validateEnv()
