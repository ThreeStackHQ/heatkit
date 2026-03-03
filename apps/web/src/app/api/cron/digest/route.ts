import { NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"
import jwt from "jsonwebtoken"
import { db, users, workspaces, sites, sessions, heatmapEvents } from "@heatkit/db"
import { eq, and, gte, count, desc, sql } from "drizzle-orm"

export const dynamic = "force-dynamic"

const resend = new Resend(process.env.RESEND_API_KEY)

// SEC-011 FIX: HTML-escape all user-controlled data before embedding in email HTML
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
}

export async function GET(req: NextRequest) {
  // Cron auth: Vercel sends Authorization: Bearer <CRON_SECRET>
  const authHeader = req.headers.get("Authorization")
  if (
    process.env.CRON_SECRET &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const oneWeekAgo = new Date()
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

  const twoWeeksAgo = new Date()
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14)

  // Get all users who haven't opted out
  const allUsers = await db
    .select({ id: users.id, email: users.email, name: users.name })
    .from(users)
    .where(eq(users.digestOptOut, false))

  let sent = 0
  let skipped = 0

  for (const user of allUsers) {
    const workspace = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.userId, user.id))
      .limit(1)
      .then((rows) => rows[0])

    if (!workspace) { skipped++; continue }

    const userSites = await db
      .select()
      .from(sites)
      .where(eq(sites.workspaceId, workspace.id))

    if (userSites.length === 0) { skipped++; continue }

    // Aggregate stats across all sites
    let totalSessionsThisWeek = 0
    let totalSessionsLastWeek = 0
    let totalRageClicks = 0
    const topPagesMap = new Map<string, number>()

    for (const site of userSites) {
      const thisWeekCount = await db
        .select({ value: count() })
        .from(sessions)
        .where(and(eq(sessions.siteId, site.id), gte(sessions.startedAt, oneWeekAgo)))
        .then((rows) => rows[0]?.value ?? 0)

      const lastWeekCount = await db
        .select({ value: count() })
        .from(sessions)
        .where(and(
          eq(sessions.siteId, site.id),
          gte(sessions.startedAt, twoWeeksAgo),
          sql`${sessions.startedAt} < ${oneWeekAgo}`
        ))
        .then((rows) => rows[0]?.value ?? 0)

      const rageClickCount = await db
        .select({ value: count() })
        .from(heatmapEvents)
        .where(and(
          eq(heatmapEvents.siteId, site.id),
          eq(heatmapEvents.eventType, "rage_click"),
          gte(heatmapEvents.ts, oneWeekAgo.getTime())
        ))
        .then((rows) => rows[0]?.value ?? 0)

      const topPages = await db
        .select({
          url: heatmapEvents.pageUrl,
          visits: count(),
        })
        .from(heatmapEvents)
        .where(and(eq(heatmapEvents.siteId, site.id), gte(heatmapEvents.ts, oneWeekAgo.getTime())))
        .groupBy(heatmapEvents.pageUrl)
        .orderBy(desc(count()))
        .limit(3)

      totalSessionsThisWeek += thisWeekCount
      totalSessionsLastWeek += lastWeekCount
      totalRageClicks += rageClickCount

      for (const p of topPages) {
        topPagesMap.set(p.url, (topPagesMap.get(p.url) ?? 0) + p.visits)
      }
    }

    if (totalSessionsThisWeek === 0) { skipped++; continue }

    // Build signed unsubscribe token
    const token = jwt.sign(
      { userId: user.id, type: "unsubscribe" },
      process.env.AUTH_SECRET ?? "secret",
      { expiresIn: "30d" }
    )

    const trend = totalSessionsLastWeek > 0
      ? Math.round(((totalSessionsThisWeek - totalSessionsLastWeek) / totalSessionsLastWeek) * 100)
      : 100
    const trendText = trend >= 0 ? `↑${trend}% vs last week` : `↓${Math.abs(trend)}% vs last week`

    const topPagesArr = Array.from(topPagesMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)

    const baseUrl = process.env.NEXTAUTH_URL ?? "https://heatkit.threestack.io"
    const unsubscribeUrl = `${baseUrl}/api/unsubscribe?token=${token}`
    const dashboardUrl = `${baseUrl}/dashboard`

    const html = buildDigestEmail({
      userName: user.name ?? user.email,
      workspaceName: workspace.name,
      sessionsThisWeek: totalSessionsThisWeek,
      trendText,
      topPages: topPagesArr,
      rageClicks: totalRageClicks,
      dashboardUrl,
      unsubscribeUrl,
    })

    await resend.emails.send({
      from: "HeatKit Digest <digest@heatkit.threestack.io>",
      to: user.email,
      subject: `HeatKit Weekly — ${workspace.name}`,
      html,
    })

    sent++
  }

  return NextResponse.json({ sent, skipped })
}

function buildDigestEmail(opts: {
  userName: string
  workspaceName: string
  sessionsThisWeek: number
  trendText: string
  topPages: Array<[string, number]>
  rageClicks: number
  dashboardUrl: string
  unsubscribeUrl: string
}) {
  // SEC-011 FIX: Escape all user-controlled strings before embedding in HTML
  const safeWorkspaceName = escapeHtml(opts.workspaceName)
  const safeUserName = escapeHtml(opts.userName)

  const topPagesHtml = opts.topPages
    .map(([url, visits]) => {
      const safeUrl = escapeHtml(url)
      return `<tr><td style="padding:4px 0;color:#d1fae5;">${safeUrl}</td><td style="padding:4px 0;color:#10b981;text-align:right;">${Number(visits)} visits</td></tr>`
    })
    .join("")

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#0a0f1a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table style="max-width:600px;margin:0 auto;padding:40px 20px;" cellpadding="0" cellspacing="0">
    <tr><td>
      <div style="text-align:center;margin-bottom:32px;">
        <span style="font-size:24px;font-weight:700;color:#10b981;">🔥 HeatKit</span>
        <p style="color:#6ee7b7;margin:8px 0 0;font-size:14px;">Weekly Digest — ${safeWorkspaceName}</p>
      </div>

      <div style="background:#111827;border:1px solid #1f2937;border-radius:12px;padding:24px;margin-bottom:24px;">
        <h2 style="margin:0 0 4px;color:#f0fdf4;font-size:18px;">Hey ${safeUserName} 👋</h2>
        <p style="margin:0;color:#9ca3af;font-size:14px;">Here's your behavioral analytics summary for the past 7 days.</p>
      </div>

      <div style="background:#111827;border:1px solid #065f46;border-radius:12px;padding:24px;margin-bottom:16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <div>
            <p style="margin:0;color:#6b7280;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;">Sessions This Week</p>
            <p style="margin:4px 0 0;color:#10b981;font-size:36px;font-weight:700;">${opts.sessionsThisWeek.toLocaleString()}</p>
          </div>
          <p style="color:#34d399;font-size:14px;">${opts.trendText}</p>
        </div>
      </div>

      ${opts.topPages.length > 0 ? `
      <div style="background:#111827;border:1px solid #1f2937;border-radius:12px;padding:24px;margin-bottom:16px;">
        <h3 style="margin:0 0 16px;color:#f0fdf4;font-size:16px;">🔥 Top Pages</h3>
        <table style="width:100%;border-collapse:collapse;">
          ${topPagesHtml}
        </table>
      </div>` : ""}

      ${opts.rageClicks > 0 ? `
      <div style="background:#1c0a0a;border:1px solid #7f1d1d;border-radius:12px;padding:24px;margin-bottom:16px;">
        <h3 style="margin:0 0 8px;color:#fca5a5;font-size:16px;">⚡ Rage Clicks Detected</h3>
        <p style="margin:0;color:#fca5a5;font-size:24px;font-weight:700;">${opts.rageClicks}</p>
        <p style="margin:4px 0 0;color:#ef4444;font-size:13px;">Users are frustrated — investigate these pages</p>
      </div>` : ""}

      <div style="text-align:center;margin:32px 0;">
        <a href="${opts.dashboardUrl}" style="display:inline-block;background:#10b981;color:#fff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">
          View Full Analytics →
        </a>
      </div>

      <div style="text-align:center;border-top:1px solid #1f2937;padding-top:24px;">
        <p style="color:#4b5563;font-size:12px;margin:0;">
          Built by <a href="https://threestack.io" style="color:#10b981;">ThreeStack</a> •
          <a href="${opts.unsubscribeUrl}" style="color:#6b7280;">Unsubscribe</a>
        </p>
      </div>
    </td></tr>
  </table>
</body>
</html>`
}
