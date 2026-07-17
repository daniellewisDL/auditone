import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Optimistic redirect only — real authorization happens server-side in
// layouts (requireTeamUser/requirePortalUser) and in every query/action
// (authorize()). Never rely on middleware alone for access control.
export function middleware(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  if (!sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/universe/:path*",
    "/risk/:path*",
    "/plan/:path*",
    "/engagements/:path*",
    "/workbench/:path*",
    "/issues/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/portal/:path*",
  ],
};
