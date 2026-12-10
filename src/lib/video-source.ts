// Detects and validates the supported video source types: direct video files,
// YouTube and Vimeo. Anything else is rejected rather than assumed playable.

export type SourceType = "MP4" | "YOUTUBE" | "VIMEO";

export type ParsedSource =
  | { ok: true; type: SourceType; playUrl: string; posterUrl: string | null }
  | { ok: false; error: string };

const FILE_EXT = /\.(mp4|m4v|webm|mov)$/i;
const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const YT_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
  "youtube-nocookie.com",
]);
const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com", "player.vimeo.com"]);

export const SOURCE_HELP =
  "Use a direct video file link (.mp4, .webm, .m4v, .mov), a YouTube link, or a Vimeo link.";

function youtubeId(url: URL): string | null {
  if (url.hostname === "youtu.be") return url.pathname.slice(1).split("/")[0] || null;
  const v = url.searchParams.get("v");
  if (v) return v;
  const [, kind, id] = url.pathname.split("/");
  return ["embed", "shorts", "live", "v"].includes(kind) ? id || null : null;
}

function vimeoId(url: URL): string | null {
  const parts = url.pathname.split("/").filter(Boolean);
  const id = url.hostname === "player.vimeo.com" ? parts[1] : parts[0];
  return id && /^\d+$/.test(id) ? id : null;
}

export function parseVideoSource(raw: string): ParsedSource {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, error: `That is not a valid link. ${SOURCE_HELP}` };
  }
  if (url.protocol !== "https:") {
    return { ok: false, error: "The link must start with https:// so it can play on a secure site." };
  }
  const host = url.hostname.toLowerCase();

  if (YT_HOSTS.has(host)) {
    const id = youtubeId(url);
    if (!id || !YT_ID.test(id)) return { ok: false, error: "Could not find the video ID in this YouTube link." };
    return {
      ok: true,
      type: "YOUTUBE",
      playUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      posterUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
  }

  if (VIMEO_HOSTS.has(host)) {
    const id = vimeoId(url);
    if (!id) return { ok: false, error: "Could not find the video ID in this Vimeo link." };
    return { ok: true, type: "VIMEO", playUrl: `https://player.vimeo.com/video/${id}`, posterUrl: null };
  }

  if (FILE_EXT.test(url.pathname)) {
    return { ok: true, type: "MP4", playUrl: url.toString(), posterUrl: null };
  }

  return { ok: false, error: `This link is not a supported video. ${SOURCE_HELP}` };
}

/** Embed URL with muted autoplay for the YouTube / Vimeo players. */
export function embedSrc(type: SourceType, playUrl: string, autoplay: boolean): string {
  const a = autoplay ? "1" : "0";
  if (type === "YOUTUBE") return `${playUrl}?autoplay=${a}&mute=1&playsinline=1&rel=0&modestbranding=1`;
  if (type === "VIMEO") return `${playUrl}?autoplay=${a}&muted=1&playsinline=1&title=0&byline=0`;
  return playUrl;
}

/** "mm:ss" or "h:mm:ss" -> seconds; empty -> null; invalid -> NaN. */
export function parseDuration(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  if (!/^\d{1,3}(:\d{1,2}){0,2}$/.test(t)) return Number.NaN;
  return t.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds)) return "";
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}
