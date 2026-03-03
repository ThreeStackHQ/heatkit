import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { db, sites, workspaces } from "@heatkit/db"
import { eq } from "drizzle-orm"
import { requireAuth } from "@/lib/auth-helpers"
import crypto from "crypto"

export const dynamic = "force-dynamic"

const CreateSiteSchema = z.object({
  name: z.string().min(1).max(100),
  domain: z.string().min(1).max(255),
})

export async function GET() {
  try {
    const { workspaceId } = await requireAuth()

    const allSites = await db
      .select()
      .from(sites)
      .where(eq(sites.workspaceId, workspaceId))

    return NextResponse.json(
      allSites.map((s) => ({
        ...s,
        snippet: buildSnippet(s.apiKey),
      }))
    )
  } catch (err) {
    if (err instanceof Error && err.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    console.error("[sites GET] error:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { workspaceId } = await requireAuth()
    const body = await req.json() as unknown
    const { name, domain } = CreateSiteSchema.parse(body)

    const apiKey = "hk_live_" + crypto.randomBytes(32).toString("hex")

    const [site] = await db.insert(sites).values({
      workspaceId,
      name,
      domain: domain.replace(/^https?:\/\//, ""),
      apiKey,
      plan: "free",
      isActive: true,
    }).returning()

    return NextResponse.json({
      ...site,
      snippet: buildSnippet(apiKey),
    }, { status: 201 })

  } catch (err) {
    if (err instanceof Error && err.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 })
    }
    console.error("[sites POST] error:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

function buildSnippet(apiKey: string) {
  return `<script defer src="https://cdn.heatkit.threestack.io/tracker.js" data-key="${apiKey}"></script>`
}
