import { NextRequest, NextResponse } from "next/server"
import { db, sites } from "@heatkit/db"
import { eq } from "drizzle-orm"

export const dynamic = "force-dynamic"

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() })
}

export async function GET(req: NextRequest) {
  const apiKey = req.nextUrl.searchParams.get("key") ?? ""

  if (!apiKey.startsWith("hk_live_")) {
    return NextResponse.json(
      { error: "Invalid API key" },
      { status: 401, headers: corsHeaders() }
    )
  }

  const site = await db
    .select()
    .from(sites)
    .where(eq(sites.apiKey, apiKey))
    .limit(1)
    .then((rows) => rows[0])

  if (!site) {
    return NextResponse.json(
      { error: "Site not found" },
      { status: 404, headers: corsHeaders() }
    )
  }

  if (!site.isActive) {
    return NextResponse.json(
      { error: "Site is inactive" },
      { status: 403, headers: corsHeaders() }
    )
  }

  return NextResponse.json(
    {
      siteId: site.id,
      domain: site.domain,
      features: {
        heatmaps: true,
        recordings: true,
      },
      samplingRate: 1.0,
    },
    { headers: corsHeaders() }
  )
}
