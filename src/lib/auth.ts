import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_SESSION_TTL,
  AGE_GATE_TTL,
  signAdminSession,
  signAgeVerification,
  verifyAdminSession,
  verifyAgeVerification,
} from "@/lib/crypto";

export const ADMIN_COOKIE = "dv_admin_session";
export const AGE_COOKIE = "dv_age_verified";

const secure = process.env.NODE_ENV === "production";

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifyAdminSession(store.get(ADMIN_COOKIE)?.value);
}

export async function setAdminSessionCookie() {
  const store = await cookies();
  store.set(ADMIN_COOKIE, signAdminSession(), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: ADMIN_SESSION_TTL,
  });
}

export async function clearAdminSessionCookie() {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}

export async function isAgeVerified(): Promise<boolean> {
  const store = await cookies();
  return verifyAgeVerification(store.get(AGE_COOKIE)?.value);
}

export async function setAgeVerifiedCookie() {
  const store = await cookies();
  store.set(AGE_COOKIE, signAgeVerification(), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: AGE_GATE_TTL,
  });
}

/** For admin pages: bounce to the login screen when there is no valid session. */
export async function requireAdmin() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
}
