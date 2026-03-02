import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { db, users, workspaces, sites, subscriptions } from "@heatkit/db"
import { eq } from "drizzle-orm"
import crypto from "crypto"

export const dynamic = "force-dynamic"

const SignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as unknown
    const { email, password, name } = SignupSchema.parse(body)

    // Check existing user
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1)

    if (existing.length > 0) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 })
    }

    const passwordHash = await bcrypt.hash(password, 12)

    // Create user
    const [user] = await db.insert(users).values({
      email: email.toLowerCase(),
      name: name ?? email.split("@")[0],
      passwordHash,
    }).returning()

    if (!user) {
      return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
    }

    // Create workspace
    const [workspace] = await db.insert(workspaces).values({
      userId: user.id,
      name: `${user.name ?? "My"}'s Workspace`,
    }).returning()

    if (!workspace) {
      return NextResponse.json({ error: "Failed to create workspace" }, { status: 500 })
    }

    // Create default site
    const apiKey = "hk_live_" + crypto.randomBytes(32).toString("hex")
    const domain = email.split("@")[1] ?? "myapp.com"

    const [site] = await db.insert(sites).values({
      workspaceId: workspace.id,
      name: "My Website",
      domain,
      apiKey,
      plan: "free",
      isActive: true,
    }).returning()

    // Create free subscription
    await db.insert(subscriptions).values({
      userId: user.id,
      tier: "free",
      status: "active",
    })

    return NextResponse.json({
      success: true,
      apiKey: site?.apiKey,
    }, { status: 201 })

  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 })
    }
    console.error("[signup] error:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
