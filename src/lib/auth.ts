import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  generateOpaqueToken,
  hashToken,
  signAdminSession,
  signAgeBlocked,
  signAgeVerification,
  signPurchaseCookie,
  verifyAdminSession,
  verifyAgeBlocked,
  verifyAgeVerification,
  verifyPurchaseCookie,
} from "@/lib/crypto";

export const ADMIN_COOKIE = "dv_admin_session";
export const VISITOR_COOKIE = "dv_visitor_id";
export const AGE_VERIFIED_COOKIE = "dv_age_verified";
export const AGE_BLOCKED_COOKIE = "dv_age_blocked";
export const PURCHASE_COOKIE = "dv_purchases";

const isProd = process.env.NODE_ENV === "production";

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  return Boolean(verifyAdminSession(token));
}

export async function setAdminSessionCookie() {
  const store = await cookies();
  store.set(ADMIN_COOKIE, signAdminSession(), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function clearAdminSessionCookie() {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}

export async function getVisitorId(): Promise<string | null> {
  const store = await cookies();
  return store.get(VISITOR_COOKIE)?.value || null;
}

export async function ensureVisitorIdCookie(): Promise<string> {
  const store = await cookies();
  const existing = store.get(VISITOR_COOKIE)?.value;
  if (existing && existing.length >= 12) return existing;
  const created = generateOpaqueToken(16);
  store.set(VISITOR_COOKIE, created, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return created;
}

export async function getAgeVerificationState(): Promise<{
  verified: boolean;
  blocked: boolean;
  method?: string;
}> {
  const store = await cookies();
  if (verifyAgeBlocked(store.get(AGE_BLOCKED_COOKIE)?.value)) {
    return { verified: false, blocked: true };
  }
  const verifiedPayload = verifyAgeVerification(store.get(AGE_VERIFIED_COOKIE)?.value);
  if (verifiedPayload) {
    return { verified: true, blocked: false, method: verifiedPayload.method };
  }
  return { verified: false, blocked: false };
}

export async function setAgeVerifiedCookie(birthYear: number, method: string) {
  const visitorId = await ensureVisitorIdCookie();
  const store = await cookies();
  store.delete(AGE_BLOCKED_COOKIE);
  store.set(AGE_VERIFIED_COOKIE, signAgeVerification({ visitorId, birthYear, method }), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

export async function setAgeBlockedCookie() {
  const visitorId = await ensureVisitorIdCookie();
  const store = await cookies();
  store.delete(AGE_VERIFIED_COOKIE);
  store.set(AGE_BLOCKED_COOKIE, signAgeBlocked(visitorId), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

export async function appendPurchaseToCookie(txId: string) {
  const store = await cookies();
  const existing = verifyPurchaseCookie(store.get(PURCHASE_COOKIE)?.value);
  const next = signPurchaseCookie([...existing, txId]);
  store.set(PURCHASE_COOKIE, next, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function verifyVideoAccess(videoId: string, accessTokenParam?: string | null) {
  const store = await cookies();
  const txIds = verifyPurchaseCookie(store.get(PURCHASE_COOKIE)?.value);

  // 1. Check explicit access token from URL (?access=...) or header
  if (accessTokenParam && accessTokenParam.length > 16) {
    const tokenHash = hashToken(accessTokenParam);
    const tx = await prisma.transaction.findFirst({
      where: {
        videoId,
        accessTokenHash: tokenHash,
        status: "PAID",
      },
    });
    if (tx && (!tx.accessExpiresAt || tx.accessExpiresAt > new Date())) {
      return tx;
    }
  }

  // 2. Check signed purchase cookie txIds against verified DB records
  if (txIds.length > 0) {
    const tx = await prisma.transaction.findFirst({
      where: {
        id: { in: txIds },
        videoId,
        status: "PAID",
      },
      orderBy: { verifiedAt: "desc" },
    });
    if (tx && (!tx.accessExpiresAt || tx.accessExpiresAt > new Date())) {
      return tx;
    }
  }

  return null;
}

