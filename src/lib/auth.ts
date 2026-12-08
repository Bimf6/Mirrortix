import crypto from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";

export const SESSION_COOKIE_NAME = "mirror_tix_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;
const MAX_AUTH_ATTEMPTS = 10;
const RATE_WINDOW_MS = 15 * 60 * 1000;

const secretCache = globalThis as unknown as {
  signingSecret?: string;
};

async function getSigningSecret(): Promise<string> {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret) return envSecret;
  if (secretCache.signingSecret) return secretCache.signingSecret;

  const existing = await sql<{ value: string }>(
    "select value from app_secrets where key = $1",
    ["session_secret"],
  );
  if (existing[0]?.value) {
    secretCache.signingSecret = existing[0].value;
    return existing[0].value;
  }

  const generated = crypto.randomBytes(32).toString("hex");
  await sql(
    "insert into app_secrets (key, value) values ($1, $2) on conflict (key) do nothing",
    ["session_secret", generated],
  );
  const confirmed = await sql<{ value: string }>(
    "select value from app_secrets where key = $1",
    ["session_secret"],
  );
  const resolved = confirmed[0]?.value ?? generated;
  secretCache.signingSecret = resolved;
  return resolved;
}

export function isSitePasswordConfigured(): boolean {
  return Boolean(process.env.SITE_PASSWORD?.trim());
}

export function verifyGatePassword(input: string): boolean {
  const candidate = input.trim();
  const envPassword = process.env.SITE_PASSWORD?.trim();
  if (!candidate || !envPassword) return false;

  const a = crypto.createHash("sha256").update(candidate).digest();
  const b = crypto.createHash("sha256").update(envPassword).digest();
  return crypto.timingSafeEqual(a, b);
}

export function getClientIpKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const rawIp =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  return crypto.createHash("sha256").update(rawIp).digest("hex");
}

export async function checkAuthRateLimit(ipKey: string): Promise<{
  allowed: boolean;
  retryAfterSeconds: number;
}> {
  const rows = await sql<{
    attempts: number;
    window_start: string | Date;
    blocked_until: string | Date | null;
  }>(
    "select attempts, window_start, blocked_until from auth_rate_limits where ip_key = $1",
    [ipKey],
  );
  const row = rows[0];
  if (!row) return { allowed: true, retryAfterSeconds: 0 };

  const nowMs = Date.now();
  if (row.blocked_until) {
    const blockedMs = new Date(row.blocked_until).getTime();
    if (blockedMs > nowMs) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((blockedMs - nowMs) / 1000)),
      };
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export async function recordFailedAuthAttempt(ipKey: string): Promise<{
  blocked: boolean;
  retryAfterSeconds: number;
}> {
  await sql(
    "delete from auth_rate_limits where window_start < now() - interval '24 hours'",
  );

  const rows = await sql<{
    attempts: number;
    window_start: string | Date;
  }>(
    "select attempts, window_start from auth_rate_limits where ip_key = $1",
    [ipKey],
  );

  const nowMs = Date.now();
  const row = rows[0];
  const windowExpired =
    !row || nowMs - new Date(row.window_start).getTime() > RATE_WINDOW_MS;
  const nextAttempts = windowExpired ? 1 : row.attempts + 1;
  const shouldBlock = nextAttempts >= MAX_AUTH_ATTEMPTS;
  const blockedUntil = shouldBlock
    ? new Date(nowMs + RATE_WINDOW_MS).toISOString()
    : null;
  const windowStart = windowExpired
    ? new Date(nowMs).toISOString()
    : new Date(row.window_start).toISOString();

  await sql(
    `insert into auth_rate_limits (ip_key, attempts, window_start, blocked_until)
     values ($1, $2, $3, $4)
     on conflict (ip_key) do update set
       attempts = excluded.attempts,
       window_start = excluded.window_start,
       blocked_until = excluded.blocked_until`,
    [ipKey, nextAttempts, windowStart, blockedUntil],
  );

  return {
    blocked: shouldBlock,
    retryAfterSeconds: shouldBlock ? Math.ceil(RATE_WINDOW_MS / 1000) : 0,
  };
}

export async function clearAuthRateLimit(ipKey: string): Promise<void> {
  await sql("delete from auth_rate_limits where ip_key = $1", [ipKey]);
}

export async function createSessionToken(): Promise<string> {
  const secret = await getSigningSecret();
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({ iat: now, exp: now + SESSION_TTL_SECONDS }),
    "utf8",
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const secret = await getSigningSecret();
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { exp?: number };
    if (typeof decoded.exp !== "number") return false;
    return decoded.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function isRequestAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function verifySameOriginRequest(request: Request): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite !== null) {
    return secFetchSite === "same-origin" || secFetchSite === "none";
  }
  const origin = request.headers.get("origin");
  return origin !== null && origin !== "null" && origin.trim() !== "";
}
