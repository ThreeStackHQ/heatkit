import { auth } from "@/auth"
import { db, workspaces } from "@heatkit/db"
import { eq } from "drizzle-orm"

export interface AuthSession {
  userId: string
  email: string
  workspaceId: string
}

export async function requireAuth(): Promise<AuthSession> {
  const session = await auth()
  if (!session?.user?.id) {
    throw new Error("Unauthorized")
  }

  const workspace = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.userId, session.user.id))
    .limit(1)
    .then((rows) => rows[0])

  if (!workspace) {
    throw new Error("Workspace not found")
  }

  return {
    userId: session.user.id,
    email: session.user.email ?? "",
    workspaceId: workspace.id,
  }
}
