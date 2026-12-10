import { prisma } from "@/lib/prisma";

// Stored in the database so the limit holds across serverless instances.
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `login:${forwarded || headers.get("x-real-ip") || "unknown"}`;
}

/** Seconds until the client may try again, or 0 when allowed. */
export async function loginRetryAfter(key: string): Promise<number> {
  const row = await prisma.loginAttempt.findUnique({ where: { key } });
  if (!row) return 0;
  const elapsed = Date.now() - row.windowStart.getTime();
  if (elapsed > WINDOW_MS) return 0;
  return row.count >= MAX_FAILURES ? Math.ceil((WINDOW_MS - elapsed) / 1000) : 0;
}

export async function recordLoginFailure(key: string) {
  const row = await prisma.loginAttempt.findUnique({ where: { key } });
  const expired = !row || Date.now() - row.windowStart.getTime() > WINDOW_MS;
  await prisma.loginAttempt.upsert({
    where: { key },
    create: { key, count: 1, windowStart: new Date() },
    update: expired ? { count: 1, windowStart: new Date() } : { count: { increment: 1 } },
  });
}

export async function clearLoginFailures(key: string) {
  await prisma.loginAttempt.deleteMany({ where: { key } });
}
