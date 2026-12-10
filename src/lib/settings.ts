import { prisma } from "@/lib/prisma";

export async function getSiteSettings() {
  return (
    (await prisma.siteSettings.findUnique({ where: { id: "default" } })) ??
    prisma.siteSettings.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } })
  );
}

/** Replaces the "{count}" token with the admin's displayed video count. */
export function withCount(text: string, count: string): string {
  return text.replaceAll("{count}", count);
}

const TELEGRAM_HOSTS = new Set(["t.me", "telegram.me", "telegram.dog", "www.t.me"]);

/** A purchase link is only accepted if it is an https Telegram link. */
export function isTelegramUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && TELEGRAM_HOSTS.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}
