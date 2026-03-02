import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { db, sites, workspaces } from "@heatkit/db"
import { eq, and } from "drizzle-orm"
import { requireAuth } from "@/lib/auth-helpers"

export const dynamic = "force-dynamic"

const UpdateSiteSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  domain: z.string().min(1).max(255).optional(),
  isActive: z.boolean().optional(),
})

async function getSiteWithOwnerCheck(siteId: string, workspaceId: string) {
  const site = await db
    .select()
    .from(sites)
    .where(and(eq(sites.id, siteId), eq(sites.workspaceId, workspaceId)))
    .limit(1)
    .then((rows) => rows[0])
  return site
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { workspaceId } = await requireAuth()
    const site = await getSiteWithOwnerCheck(params.id, workspaceId)
    if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 })

    return NextResponse.json({
      ...site,
      snippet: `<script defer src="https://cdn.heatkit.threestack.io/tracker.js" data-key="${site.apiKey}"></script>`,
    })
  } catch (err) {
    if (err instanceof Error && err.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { workspaceId } = await requireAuth()
    const existing = await getSiteWithOwnerCheck(params.id, workspaceId)
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

    const body = await req.json() as unknown
    const updates = UpdateSiteSchema.parse(body)

    const cleaned: Partial<typeof updates & { domain: string }> = {}
    if (updates.name) cleaned.name = updates.name
    if (updates.domain) cleaned.domain = updates.domain.replace(/^https?:\/\//, "")
    if (typeof updates.isActive === "boolean") cleaned.isActive = updates.isActive

    const [updated] = await db
      .update(sites)
      .set(cleaned)
      .where(eq(sites.id, params.id))
      .returning()

    return NextResponse.json(updated)
  } catch (err) {
    if (err instanceof Error && err.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 })
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { workspaceId } = await requireAuth()
    const existing = await getSiteWithOwnerCheck(params.id, workspaceId)
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

    await db.delete(sites).where(eq(sites.id, params.id))
    return NextResponse.json({ success: true })
  } catch (err) {
    if (err instanceof Error && err.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
