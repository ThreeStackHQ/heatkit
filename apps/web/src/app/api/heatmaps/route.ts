import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { db, heatmapEvents, sites, sessions } from "@heatkit/db"
import { eq, and, gte, sql } from "drizzle-orm"
import { requireAuth } from "@/lib/auth-helpers"

export const dynamic = "force-dynamic"

const QuerySchema = z.object({
  siteId: z.string(),
  url: z.string().optional(),
  dateRange: z.enum(["7d", "30d"]).default("7d"),
  device: z.enum(["all", "mobile", "tablet", "desktop"]).default("all"),
  eventType: z.enum(["click", "move", "scroll", "all"]).default("click"),
})

export async function GET(req: NextRequest) {
  try {
    const { workspaceId } = await requireAuth()
    const sp = req.nextUrl.searchParams

    const query = QuerySchema.parse({
      siteId: sp.get("siteId"),
      url: sp.get("url") ?? undefined,
      dateRange: sp.get("dateRange") ?? "7d",
      device: sp.get("device") ?? "all",
      eventType: sp.get("eventType") ?? "click",
    })

    // Ownership check
    const site = await db
      .select({ id: sites.id })
      .from(sites)
      .where(and(eq(sites.id, query.siteId), eq(sites.workspaceId, workspaceId)))
      .limit(1)
      .then((rows) => rows[0])

    if (!site) {
      return NextResponse.json({ error: "Site not found" }, { status: 404 })
    }

    const days = query.dateRange === "7d" ? 7 : 30
    const dateStart = new Date()
    dateStart.setDate(dateStart.getDate() - days)
    const tsStart = dateStart.getTime()

    // Build conditions
    const conditions = [
      eq(heatmapEvents.siteId, query.siteId),
      gte(heatmapEvents.ts, tsStart),
    ]

    if (query.url) {
      conditions.push(eq(heatmapEvents.pageUrl, query.url))
    }

    if (query.eventType !== "all") {
      conditions.push(eq(heatmapEvents.eventType, query.eventType as "click" | "move" | "scroll" | "rage_click"))
    }

    // Normalize and aggregate
    const rawEvents = await db
      .select({
        x: heatmapEvents.x,
        y: heatmapEvents.y,
        viewportW: heatmapEvents.viewportW,
        viewportH: heatmapEvents.viewportH,
      })
      .from(heatmapEvents)
      .where(and(...conditions))
      .limit(100_000) // safety cap

    // Normalize to 1920x1080, bucket by 20px
    const bucketMap = new Map<string, number>()
    for (const ev of rawEvents) {
      const normX = Math.round((ev.x * 1920) / Math.max(ev.viewportW, 1) / 20) * 20
      const normY = Math.round((ev.y * 1080) / Math.max(ev.viewportH, 1) / 20) * 20
      const key = `${normX}:${normY}`
      bucketMap.set(key, (bucketMap.get(key) ?? 0) + 1)
    }

    const points = Array.from(bucketMap.entries()).map(([key, value]) => {
      const [x, y] = key.split(":").map(Number)
      return { x, y, value }
    })

    const maxValue = points.reduce((m, p) => Math.max(m, p.value), 0)

    return NextResponse.json({
      points,
      maxValue,
      totalEvents: rawEvents.length,
      url: query.url ?? null,
    })

  } catch (err) {
    if (err instanceof Error && err.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 })
    }
    console.error("[heatmaps] error:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
