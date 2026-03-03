import { NextRequest, NextResponse } from "next/server"
import { db, sessions, heatmapEvents, sites, eq, and, gte, sql, desc, count, avg, sum } from "@heatkit/db"
import { requireAuth } from "@/lib/auth-helpers"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest, { params }: { params: { siteId: string } }) {
  try {
    const { workspaceId } = await requireAuth()
    const range = req.nextUrl.searchParams.get("range") ?? "7d"
    const days = range === "30d" ? 30 : 7

    // Ownership check
    const site = await db
      .select({ id: sites.id })
      .from(sites)
      .where(and(eq(sites.id, params.siteId), eq(sites.workspaceId, workspaceId)))
      .limit(1)
      .then((rows) => rows[0])

    if (!site) {
      return NextResponse.json({ error: "Site not found" }, { status: 404 })
    }

    const dateStart = new Date()
    dateStart.setDate(dateStart.getDate() - days)

    // Sessions overview
    const sessionsData = await db
      .select({
        sessionCount: count(),
        avgDuration: avg(sessions.durationMs),
        bounces: sql<number>`SUM(CASE WHEN ${sessions.isBounce} THEN 1 ELSE 0 END)`,
        deviceMobile: sql<number>`SUM(CASE WHEN ${sessions.device} = 'mobile' THEN 1 ELSE 0 END)`,
        deviceTablet: sql<number>`SUM(CASE WHEN ${sessions.device} = 'tablet' THEN 1 ELSE 0 END)`,
        deviceDesktop: sql<number>`SUM(CASE WHEN ${sessions.device} = 'desktop' THEN 1 ELSE 0 END)`,
      })
      .from(sessions)
      .where(and(eq(sessions.siteId, params.siteId), gte(sessions.startedAt, dateStart)))
      .then((rows) => rows[0])

    // BUG-001 FIX: pageStats is never pre-aggregated, so derive top pages directly
    // from heatmapEvents. GROUP BY pageUrl → count events as pageviews proxy.
    // count(DISTINCT sessionId) gives unique visitor approximation.
    const tsStart = dateStart.getTime()
    const topPages = await db
      .select({
        url: heatmapEvents.pageUrl,
        pageviews: count(),
        uniqueVisitors: sql<number>`COUNT(DISTINCT ${heatmapEvents.sessionId})`,
        avgDuration: sql<number>`0`, // not available from raw events; placeholder
      })
      .from(heatmapEvents)
      .where(and(
        eq(heatmapEvents.siteId, params.siteId),
        gte(heatmapEvents.ts, tsStart),
      ))
      .groupBy(heatmapEvents.pageUrl)
      .orderBy(desc(count()))
      .limit(10)

    // Daily sessions for chart
    const dailySessions = await db
      .select({
        date: sql<string>`DATE(${sessions.startedAt})`,
        sessions: count(),
      })
      .from(sessions)
      .where(and(eq(sessions.siteId, params.siteId), gte(sessions.startedAt, dateStart)))
      .groupBy(sql`DATE(${sessions.startedAt})`)
      .orderBy(sql`DATE(${sessions.startedAt})`)

    const totalSessions = sessionsData?.sessionCount ?? 0
    const totalBounces = Number(sessionsData?.bounces ?? 0)

    return NextResponse.json({
      overview: {
        sessions: totalSessions,
        pageviews: topPages.reduce((s, p) => s + Number(p.pageviews ?? 0), 0),
        uniqueVisitors: topPages.reduce((s, p) => s + Number(p.uniqueVisitors ?? 0), 0),
        avgDurationMs: Math.round(Number(sessionsData?.avgDuration ?? 0)),
        bounceRate: totalSessions > 0 ? Math.round((totalBounces / totalSessions) * 1000) / 1000 : 0,
      },
      topPages: topPages.map((p) => ({
        url: p.url,
        pageviews: Number(p.pageviews ?? 0),
        avgDuration: Math.round(Number(p.avgDuration ?? 0)),
      })),
      deviceBreakdown: {
        mobile: totalSessions > 0 ? Math.round((Number(sessionsData?.deviceMobile ?? 0) / totalSessions) * 1000) / 1000 : 0,
        tablet: totalSessions > 0 ? Math.round((Number(sessionsData?.deviceTablet ?? 0) / totalSessions) * 1000) / 1000 : 0,
        desktop: totalSessions > 0 ? Math.round((Number(sessionsData?.deviceDesktop ?? 0) / totalSessions) * 1000) / 1000 : 0,
      },
      dailySessions: dailySessions.map((d) => ({
        date: d.date,
        sessions: d.sessions,
      })),
    })

  } catch (err) {
    if (err instanceof Error && err.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    console.error("[analytics] error:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
