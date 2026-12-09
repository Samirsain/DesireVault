export type SupportedCurrency = "INR" | "USD";

export function formatPrice(amountMinor: number, currency = "INR"): string {
  const major = amountMinor / 100;
  const hasFraction = amountMinor % 100 !== 0;
  const locale = currency === "USD" ? "en-US" : "en-IN";

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(major);
}

export function calculateDiscountPercent(
  originalMinor: number,
  discountedMinor: number
): number {
  if (originalMinor <= 0 || discountedMinor >= originalMinor) return 0;
  return Math.round(((originalMinor - discountedMinor) / originalMinor) * 100);
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || `vault-release-${Date.now().toString(36)}`;
}

export function parseTags(tagsJson: string | string[] | null | undefined): string[] {
  if (Array.isArray(tagsJson)) return tagsJson.filter(Boolean);
  if (!tagsJson) return [];
  try {
    const parsed = JSON.parse(tagsJson);
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function qualityLabel(quality: string): string {
  switch (quality) {
    case "4K":
      return "4K Ultra HD";
    case "FULL_HD":
      return "Full HD 1080p";
    case "HD":
    default:
      return "HD 720p";
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

