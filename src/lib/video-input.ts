import { z } from "zod";

const httpsUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => {
    try {
      return new URL(v).protocol === "https:";
    } catch {
      return false;
    }
  }, "Must be an https:// link");

export const VideoInput = z.object({
  title: z.string().trim().min(1, "Title is required").max(140),
  description: z.string().trim().max(1000).nullish(),
  sourceUrl: z.string().trim().min(1, "Video link is required").max(1000),
  thumbnailUrl: httpsUrl.nullish().or(z.literal("")),
  durationSeconds: z.number().int().min(0).max(86400).nullish(),
  isActive: z.boolean().optional(),
});

export const VideoPatch = VideoInput.partial().extend({
  isFeatured: z.boolean().optional(),
  homeSlot: z.number().int().min(1).max(4).nullable().optional(),
});

/**
 * Checks that a direct video file link answers and looks like video.
 * Returns an error to block saving, a warning to show alongside a save, or nothing.
 */
export async function probeVideoFile(url: string): Promise<{ error?: string; warning?: string }> {
  try {
    const res = await fetch(url, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(6000) });
    if (res.status === 404 || res.status === 410) {
      return { error: `The video file was not found at this link (HTTP ${res.status}).` };
    }
    const type = res.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (type && !type.startsWith("video/") && type !== "application/octet-stream" && type !== "binary/octet-stream") {
      return { error: `This link does not point to a video file (it returned ${type}).` };
    }
    if (!res.ok) {
      return { warning: `The video host answered HTTP ${res.status}. Open the homepage and check it plays.` };
    }
    return {};
  } catch {
    return { warning: "Could not reach the video host to check the link. Open the homepage and check it plays." };
  }
}
