import { NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import { db, users } from "@heatkit/db"
import { eq } from "drizzle-orm"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? ""
  if (!token) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 })
  }

  try {
    const payload = jwt.verify(token, process.env.AUTH_SECRET ?? "secret") as {
      userId: string
      type: string
    }

    if (payload.type !== "unsubscribe") {
      return NextResponse.json({ error: "Invalid token type" }, { status: 400 })
    }

    await db
      .update(users)
      .set({ digestOptOut: true })
      .where(eq(users.id, payload.userId))

    return new NextResponse(
      `<!DOCTYPE html><html><body style="font-family:sans-serif;text-align:center;padding:60px;background:#0a0f1a;color:#d1fae5;">
        <h1 style="color:#10b981;">✅ Unsubscribed</h1>
        <p>You've been removed from HeatKit weekly digest emails.</p>
      </body></html>`,
      { status: 200, headers: { "Content-Type": "text/html" } }
    )

  } catch (err) {
    return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 })
  }
}
