import { NextResponse } from "next/server";
import {
  checkAuthRateLimit,
  clearAuthRateLimit,
  createSessionToken,
  getClientIpKey,
  isSitePasswordConfigured,
  recordFailedAuthAttempt,
  SESSION_COOKIE_NAME,
  verifyGatePassword,
  verifySameOriginRequest,
} from "@/lib/auth";

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const ipKey = getClientIpKey(request);
  const limit = await checkAuthRateLimit(ipKey);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  if (!isSitePasswordConfigured()) {
    return NextResponse.json(
      {
        error:
          "Site password is not configured yet. Please set SITE_PASSWORD in Grok Build Secrets.",
      },
      { status: 503 },
    );
  }

  let body: { password?: unknown };
  try {
    body = (await request.json()) as { password?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const password = typeof body.password === "string" ? body.password : "";
  const valid = verifyGatePassword(password);
  if (!valid) {
    const failed = await recordFailedAuthAttempt(ipKey);
    if (failed.blocked) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(failed.retryAfterSeconds) },
        },
      );
    }
    return NextResponse.json(
      { error: "Incorrect password. Please try again." },
      { status: 401 },
    );
  }

  await clearAuthRateLimit(ipKey);

  const token = await createSessionToken();
  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.url.startsWith("https://");

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
  return response;
}

export async function DELETE(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
