import { auth } from "@/auth"
import { NextResponse } from "next/server"

const PROTECTED_PREFIXES = ["/dashboard", "/sites", "/heatmaps", "/recordings", "/analytics", "/settings"]

export default auth((req) => {
  const { pathname } = req.nextUrl
  const isAuthenticated = !!req.auth

  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))

  if (isProtected && !isAuthenticated) {
    const loginUrl = new URL("/login", req.url)
    loginUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(loginUrl)
  }

  if ((pathname === "/login" || pathname === "/signup") && isAuthenticated) {
    return NextResponse.redirect(new URL("/sites", req.url))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ["/((?!api/auth|api/v1|api/widget|api/unsubscribe|_next/static|_next/image|favicon.ico).*)"],
}
