import crypto from "node:crypto";

function sessionSecret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 16) {
    throw new Error("Security configuration error: SESSION_SECRET is missing or too short.");
  }
  return value;
}

function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/** Checks the admin login against ADMIN_EMAIL / ADMIN_PASSWORD (server-only env vars). */
export function verifyAdminCredentials(email: string, password: string): boolean {
  const configuredEmail = process.env.ADMIN_EMAIL;
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredEmail || !configuredPassword || !email || !password) return false;
  const emailOk = safeEqual(email.trim().toLowerCase(), configuredEmail.trim().toLowerCase());
  const passwordOk = safeEqual(password, configuredPassword);
  return emailOk && passwordOk;
}

interface SignedEnvelope<T> {
  d: T;
  exp: number;
}

function signData<T>(data: T, ttlSeconds: number): string {
  const envelope: SignedEnvelope<T> = { d: data, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const encoded = Buffer.from(JSON.stringify(envelope), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", sessionSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyData<T>(token: string | undefined | null): T | null {
  if (!token) return null;
  const [encoded, sig, extra] = token.split(".");
  if (!encoded || !sig || extra !== undefined) return null;
  const expected = crypto.createHmac("sha256", sessionSecret()).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SignedEnvelope<T>;
    if (typeof parsed?.exp !== "number" || Math.floor(Date.now() / 1000) > parsed.exp) return null;
    return parsed.d;
  } catch {
    return null;
  }
}

export const ADMIN_SESSION_TTL = 60 * 60 * 12; // 12h
export const AGE_GATE_TTL = 60 * 60 * 24 * 30; // 30 days

export function signAdminSession(): string {
  return signData({ role: "admin", iat: Date.now() }, ADMIN_SESSION_TTL);
}

export function verifyAdminSession(token: string | undefined | null): boolean {
  return verifyData<{ role: string }>(token)?.role === "admin";
}

export function signAgeVerification(): string {
  return signData({ adult: true }, AGE_GATE_TTL);
}

export function verifyAgeVerification(token: string | undefined | null): boolean {
  return verifyData<{ adult: boolean }>(token)?.adult === true;
}
