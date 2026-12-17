import { NextResponse } from "next/server";

import { getPublicEnvironment } from "@/lib/env/public";
import { revokeParentSession } from "@/lib/parent-portal/server";
import { PARENT_SESSION_COOKIE } from "@/lib/parent-portal/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Returns the origin to send the parent back to, or null for a cross-origin
 * request. A browser-sent Origin is trusted when it matches either the
 * configured application origin or the origin this request was actually
 * addressed to (preview deployments, www/apex aliases). A cross-site page
 * cannot make its Origin equal the target host, so CSRF protection holds.
 */
function allowedRedirectOrigin(request: Request): string | null {
  const applicationOrigin = new URL(getPublicEnvironment().NEXT_PUBLIC_APP_URL)
    .origin;
  const origin = request.headers.get("origin");
  if (!origin) return applicationOrigin;
  try {
    const originUrl = new URL(origin).origin;
    if (originUrl === applicationOrigin) return applicationOrigin;
    if (originUrl === new URL(request.url).origin) return originUrl;
    return null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const redirectOrigin = allowedRedirectOrigin(request);
  if (!redirectOrigin) {
    return NextResponse.json({ message: "Request rejected." }, { status: 403 });
  }
  await revokeParentSession();
  const response = NextResponse.redirect(
    new URL("/parent/login", redirectOrigin),
    303,
  );
  response.cookies.set(PARENT_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/parent",
    maxAge: 0,
    expires: new Date(0),
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export function GET() {
  return NextResponse.json(
    { message: "Method not allowed." },
    { status: 405, headers: { Allow: "POST" } },
  );
}
