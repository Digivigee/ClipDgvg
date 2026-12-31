import { NextRequest, NextResponse } from "next/server";

/**
 * Alias forwarding /api/youtube/callback to the existing /api/social/callback/youtube handler
 * so either Google Cloud Console OAuth redirect URI works seamlessly.
 */
export async function GET(request: NextRequest) {
  const target = new URL("/api/social/callback/youtube", request.url);
  target.search = request.nextUrl.search;
  return NextResponse.redirect(target);
}
