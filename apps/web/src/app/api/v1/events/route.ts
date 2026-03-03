import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { db, sites, heatmapEvents, recordingChunks, sessions, subscriptions, workspaces } from "@heatkit/db"
import { eq, and, gte, count } from "drizzle-orm"
import { TIER_LIMITS, getBillingPeriodStart } from "@/lib/tier"

export const dynamic = "force-dynamic"

const EventSchema = z.object({
  sessionId: z.string(),
  visitorId: z.string().optional(), // BUG-002 FIX: accept visitorId from tracker for cross-session visitor identification
  eventType: z.enum(["click", "move", "scroll", "rage_click"]),
  x: z.number().int(),
  y: z.number().int(),
  pageUrl: z.string().url(),
  viewportW: z.number().int().positive(),
  viewportH: z.number().int().positive(),
  ts: z.number().int().positive(),
})

const BatchSchema = z.array(EventSchema).max(1000)

// In-memory rate limiter: 500 req/min per siteId
const rateLimitMap = new Map<string, number[]>()
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX = 500

function checkRateLimit(siteId: string): boolean {
  const now = Date.now()
  const timestamps = rateLimitMap.get(siteId) ?? []
  const windowStart = now - RATE_LIMIT_WINDOW_MS
  const filtered = timestamps.filter((t) => t > windowStart)
  filtered.push(now)
  rateLimitMap.set(siteId, filtered)
  return filtered.length <= RATE_LIMIT_MAX
}

// Dedup cache: siteId+sessionId+eventType+ts → inserted
const dedupCache = new Map<string, number>()
const DEDUP_WINDOW_MS = 1_000

function isDuplicate(siteId: string, sessionId: string, eventType: string, ts: number): boolean {
  const key = `${siteId}:${sessionId}:${eventType}:${ts}`
  const last = dedupCache.get(key)
  if (last && Date.now() - last < DEDUP_WINDOW_MS) return true
  dedupCache.set(key, Date.now())
  return false
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-API-Key",
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() })
}

export async function POST(req: NextRequest) {
  // API Key auth
  const apiKey =
    req.headers.get("X-API-Key") ??
    req.nextUrl.searchParams.get("key") ?? ""

  if (!apiKey.startsWith("hk_live_")) {
    return NextResponse.json(
      { error: "Invalid API key format" },
      { status: 401, headers: corsHeaders() }
    )
  }

  const site = await db
    .select()
    .from(sites)
    .where(eq(sites.apiKey, apiKey))
    .limit(1)
    .then((rows) => rows[0])

  if (!site || !site.isActive) {
    return NextResponse.json(
      { error: "Invalid or inactive API key" },
      { status: 401, headers: corsHeaders() }
    )
  }

  // Rate limit
  if (!checkRateLimit(site.id)) {
    return NextResponse.json(
      { error: "Rate limit exceeded (500 req/min)" },
      { status: 429, headers: corsHeaders() }
    )
  }

  // Parse body
  const body = await req.json().catch(() => null) as unknown
  const result = BatchSchema.safeParse(body)
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.errors },
      { status: 400, headers: corsHeaders() }
    )
  }

  const events = result.data

  // Tier session limit check — count unique sessions in this batch
  const uniqueSessions = [...new Set(events.map((e) => e.sessionId))]

  const workspace = await db
    .select({ userId: workspaces.userId })
    .from(workspaces)
    .where(eq(workspaces.id, site.workspaceId))
    .limit(1)
    .then((rows) => rows[0])

  const sub = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, workspace?.userId ?? ""))
    .limit(1)
    .then((rows) => rows[0])

  const tier = (sub?.tier ?? "free") as "free" | "pro" | "business"
  const periodStart = getBillingPeriodStart(sub?.currentPeriodEnd ?? null)
  const existingCount = await db
    .select({ value: count() })
    .from(sessions)
    .where(and(eq(sessions.siteId, site.id), gte(sessions.startedAt, periodStart)))
    .then((rows) => rows[0]?.value ?? 0)

  const limit = TIER_LIMITS[tier].sessionsPerMonth
  if (existingCount + uniqueSessions.length > limit) {
    return NextResponse.json(
      {
        error: `Session limit reached (${limit}/mo on ${tier} plan). Upgrade at https://heatkit.threestack.io/dashboard/billing`,
      },
      { status: 429, headers: corsHeaders() }
    )
  }

  // Process events — filter duplicates
  let skipped = 0
  const toInsert: Array<typeof heatmapEvents.$inferInsert> = []
  const rageClicks: Map<string, Array<typeof events[0]>> = new Map()

  for (const event of events) {
    if (isDuplicate(site.id, event.sessionId, event.eventType, event.ts)) {
      skipped++
      continue
    }
    toInsert.push({
      siteId: site.id,
      sessionId: event.sessionId,
      eventType: event.eventType,
      x: event.x,
      y: event.y,
      pageUrl: event.pageUrl,
      viewportW: event.viewportW,
      viewportH: event.viewportH,
      ts: event.ts,
    })

    if (event.eventType === "rage_click") {
      const arr = rageClicks.get(event.sessionId) ?? []
      arr.push(event)
      rageClicks.set(event.sessionId, arr)
    }
  }

  // Bulk insert events
  if (toInsert.length > 0) {
    await db.insert(heatmapEvents).values(toInsert)
  }

  // Upsert sessions
  for (const sessionId of uniqueSessions) {
    const eventsForSession = events.filter((e) => e.sessionId === sessionId)
    const firstEvent = eventsForSession[0]
    const urls = [...new Set(eventsForSession.map((e) => e.pageUrl))]
    const minTs = Math.min(...eventsForSession.map((e) => e.ts))
    const maxTs = Math.max(...eventsForSession.map((e) => e.ts))

    // BUG-002 FIX: use actual visitorId from tracker (persistent localStorage UUID)
    // for cross-session visitor identification; fall back to sessionId if not provided
    const visitorId = eventsForSession[0]?.visitorId ?? sessionId
    await db
      .insert(sessions)
      .values({
        id: sessionId,
        siteId: site.id,
        visitorId,
        startedAt: new Date(minTs),
        durationMs: maxTs - minTs,
        pageCount: urls.length,
        isBounce: urls.length === 1,
      })
      .onConflictDoUpdate({
        target: sessions.id,
        set: {
          durationMs: maxTs - minTs,
          pageCount: urls.length,
          isBounce: urls.length === 1,
          updatedAt: new Date(),
        },
      })
  }

  // Upsert recording chunks for rage_clicks
  for (const [sessionId, clicks] of rageClicks) {
    await db.insert(recordingChunks).values({
      sessionId,
      seq: Date.now(),
      eventsJson: clicks,
    })
  }

  return NextResponse.json(
    { received: toInsert.length, skipped },
    { headers: corsHeaders() }
  )
}
