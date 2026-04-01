import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { auth } from "@/lib/auth";

/**
 * Use Node.js runtime so we can access the database via Prisma
 * for admin role verification. The Edge runtime does not support
 * the PostgreSQL adapter used by this project.
 */
export const runtime = "nodejs";

// ---------------------------------------------------------------------------
// Route classification helpers
// ---------------------------------------------------------------------------

/** Routes that require an admin role. */
function isAdminRoute(pathname: string): boolean {
  return pathname.startsWith("/admin");
}

/** Routes that require any authenticated user. */
function isProtectedRoute(pathname: string): boolean {
  return (
    pathname === "/checkout" ||
    pathname === "/orders" ||
    pathname.startsWith("/orders/")
  );
}

// ---------------------------------------------------------------------------
// Redirect / response helpers
// ---------------------------------------------------------------------------

function redirectToSignIn(request: NextRequest): NextResponse {
  const signInUrl = new URL("/sign-in", request.url);
  signInUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
  return NextResponse.redirect(signInUrl);
}

function forbiddenResponse(): NextResponse {
  return new NextResponse("Forbidden", { status: 403 });
}

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Fast check: does a session cookie exist at all?
  // getSessionCookie only verifies the cookie is present, not that the
  // session is still valid. This is intentional — it avoids a DB round-trip
  // for the common case where the cookie has already expired or been deleted.
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    return redirectToSignIn(request);
  }

  // For admin routes we need to verify the user actually has the admin role.
  // This requires a server-side session lookup (DB call).
  if (isAdminRoute(pathname)) {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    // Session cookie existed but the session is invalid / expired.
    if (!session) {
      return redirectToSignIn(request);
    }

    // Session is valid but the user is not an admin.
    if (session.user.role !== "admin") {
      return forbiddenResponse();
    }
  }

  // For non-admin protected routes the cookie existence check is sufficient.
  // The actual session validation will happen server-side in the page/action.
  // This keeps middleware fast for checkout and order pages.
  if (isProtectedRoute(pathname)) {
    // Cookie exists — allow the request through.
    // If the session turns out to be invalid, the page itself will handle it.
    return NextResponse.next();
  }

  return NextResponse.next();
}

// ---------------------------------------------------------------------------
// Matcher — only run middleware on protected routes
// ---------------------------------------------------------------------------

export const config = {
  matcher: ["/admin/:path*", "/checkout", "/orders/:path*"],
};
