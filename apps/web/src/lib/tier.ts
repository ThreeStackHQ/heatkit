import { db, subscriptions, sessions } from "@heatkit/db"
import { eq, and, gte, count } from "drizzle-orm"

export type Tier = "free" | "pro" | "business"

export const TIER_LIMITS: Record<Tier, { sessionsPerMonth: number }> = {
  free: { sessionsPerMonth: 1_000 },
  pro: { sessionsPerMonth: 50_000 },
  business: { sessionsPerMonth: 500_000 },
}

export async function getUserTier(userId: string): Promise<Tier> {
  const sub = await db
    .select({ tier: subscriptions.tier })
    .from(subscriptions)
    .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, "active")))
    .limit(1)
    .then((rows) => rows[0])

  return (sub?.tier as Tier) ?? "free"
}

export async function getSessionCount(siteId: string, billingPeriodStart: Date): Promise<number> {
  const result = await db
    .select({ value: count() })
    .from(sessions)
    .where(and(eq(sessions.siteId, siteId), gte(sessions.startedAt, billingPeriodStart)))
    .then((rows) => rows[0])

  return result?.value ?? 0
}

export function getBillingPeriodStart(periodEnd: Date | null): Date {
  if (periodEnd) {
    const start = new Date(periodEnd)
    start.setMonth(start.getMonth() - 1)
    return start
  }
  // Default to start of current month
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), 1)
}
