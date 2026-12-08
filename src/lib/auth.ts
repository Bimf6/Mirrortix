import crypto from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";

export const SESSION_COOKIE_NAME = "mirror_tix_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;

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

export async function verifyGatePassword(input: string): Promise<boolean> {
  const candidate = input.trim();
  if (!candidate) return false;

  const envPassword = process.env.SITE_PASSWORD?.trim();
  if (envPassword) {
    const a = crypto.createHash("sha256").update(candidate).digest();
    const b = crypto.createHash("sha256").update(envPassword).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const rows = await sql<{ key: string; value: string }>(
    "select key, value from app_config where key in ($1, $2)",
    ["gate_salt", "gate_hash"],
  );
  const salt = rows.find((r) => r.key === "gate_salt")?.value;
  const expectedHex = rows.find((r) => r.key === "gate_hash")?.value;
  if (!salt || !expectedHex) return false;

  const derived = crypto.scryptSync(candidate, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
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
