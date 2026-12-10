import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setAdminSessionCookie } from "@/lib/auth";
import { verifyAdminCredentials } from "@/lib/crypto";
import { clearLoginFailures, clientKey, loginRetryAfter, recordLoginFailure } from "@/lib/rate-limit";

const LoginSchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(200),
});

export async function POST(req: NextRequest) {
  const key = clientKey(req.headers);
  const retryAfter = await loginRetryAfter(key);
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${Math.ceil(retryAfter / 60)} minutes.` },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  const parsed = LoginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  }

  if (!verifyAdminCredentials(parsed.data.email, parsed.data.password)) {
    await recordLoginFailure(key);
    return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  }

  await clearLoginFailures(key);
  await setAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
