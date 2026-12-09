import crypto from "node:crypto";

function requireEnvSecret(key: "SESSION_SECRET" | "VIDEO_SIGNING_SECRET" | "PAYMENT_WEBHOOK_SECRET"): string {
  const value = process.env[key];
  if (!value || value.length < 16) {
    throw new Error(`Security configuration error: ${key} is missing or too short.`);
  }
  return value;
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function verifyAdminPassword(candidate: string): boolean {
  const configured = process.env.ADMIN_PASSWORD;
  if (!configured || !candidate) return false;
  const h1 = crypto.createHash("sha256").update(candidate).digest();
  const h2 = crypto.createHash("sha256").update(configured).digest();
  return crypto.timingSafeEqual(h1, h2);
}

interface SignedEnvelope<T> {
  d: T;
  exp: number;
}

function signData<T>(data: T, secret: string, ttlSeconds: number): string {
  const envelope: SignedEnvelope<T> = {
    d: data,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(envelope), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyData<T>(token: string | undefined | null, secret: string): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SignedEnvelope<T>;
    if (!parsed || typeof parsed.exp !== "number") return null;
    if (Math.floor(Date.now() / 1000) > parsed.exp) return null;
    return parsed.d;
  } catch {
    return null;
  }
}

export interface AdminSessionPayload {
  role: "admin";
  iat: number;
}

export function signAdminSession(): string {
  return signData<AdminSessionPayload>(
    { role: "admin", iat: Date.now() },
    requireEnvSecret("SESSION_SECRET"),
    60 * 60 * 12 // 12h
  );
}

export function verifyAdminSession(token: string | undefined | null): AdminSessionPayload | null {
  const res = verifyData<AdminSessionPayload>(token, requireEnvSecret("SESSION_SECRET"));
  return res?.role === "admin" ? res : null;
}

export interface AgeVerifiedPayload {
  verified: true;
  visitorId: string;
  birthYear: number;
  method: string;
}

export function signAgeVerification(payload: Omit<AgeVerifiedPayload, "verified">): string {
  return signData<AgeVerifiedPayload>(
    { ...payload, verified: true },
    requireEnvSecret("SESSION_SECRET"),
    60 * 60 * 24 // 24h
  );
}

export function verifyAgeVerification(token: string | undefined | null): AgeVerifiedPayload | null {
  const res = verifyData<AgeVerifiedPayload>(token, requireEnvSecret("SESSION_SECRET"));
  return res?.verified === true ? res : null;
}

export function signAgeBlocked(visitorId: string): string {
  return signData<{ blocked: true; visitorId: string }>(
    { blocked: true, visitorId },
    requireEnvSecret("SESSION_SECRET"),
    60 * 60 * 24 // 24h minor lockout for session
  );
}

export function verifyAgeBlocked(token: string | undefined | null): boolean {
  const res = verifyData<{ blocked: true; visitorId: string }>(token, requireEnvSecret("SESSION_SECRET"));
  return res?.blocked === true;
}

export interface PurchaseCookiePayload {
  txIds: string[];
}

export function signPurchaseCookie(txIds: string[]): string {
  return signData<PurchaseCookiePayload>(
    { txIds: Array.from(new Set(txIds)).slice(-30) },
    requireEnvSecret("SESSION_SECRET"),
    60 * 60 * 24 * 30 // 30 days
  );
}

export function verifyPurchaseCookie(token: string | undefined | null): string[] {
  const res = verifyData<PurchaseCookiePayload>(token, requireEnvSecret("SESSION_SECRET"));
  return Array.isArray(res?.txIds) ? res.txIds : [];
}

export interface StreamTokenPayload {
  videoId: string;
  txId: string;
  visitorId: string;
}

export function signVideoStreamToken(payload: StreamTokenPayload, ttlSeconds = 600): string {
  return signData<StreamTokenPayload>(payload, requireEnvSecret("VIDEO_SIGNING_SECRET"), ttlSeconds);
}

export function verifyVideoStreamToken(token: string | undefined | null): StreamTokenPayload | null {
  const res = verifyData<StreamTokenPayload>(token, requireEnvSecret("VIDEO_SIGNING_SECRET"));
  if (!res?.videoId || !res?.txId) return null;
  return res;
}

export function signWebhookBody(rawBody: string, customSecret?: string): string {
  const secret = customSecret || requireEnvSecret("PAYMENT_WEBHOOK_SECRET");
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  customSecret?: string
): boolean {
  if (!signatureHeader) return false;
  const secret = customSecret || requireEnvSecret("PAYMENT_WEBHOOK_SECRET");
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(signatureHeader.trim());
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  keySecret: string
): boolean {
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const a = Buffer.from(signature.trim());
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

