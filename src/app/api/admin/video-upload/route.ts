import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";

const EXT: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "video/x-m4v": "m4v",
};

// Hands the admin's browser a one-time Supabase upload URL so the video goes straight to storage:
// Vercel functions reject request bodies over 4.5 MB, far smaller than a video.
export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const base = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_VIDEO_BUCKET || "videos";
  if (!base || !key) {
    return NextResponse.json({ error: "Video upload is not set up yet. Paste a video link instead." }, { status: 501 });
  }

  const body = await req.json().catch(() => null);
  const ext = EXT[body?.type];
  if (!ext) return NextResponse.json({ error: "Upload an MP4, WebM, MOV or M4V video." }, { status: 400 });

  const path = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  const headers = { Authorization: `Bearer ${key}`, apikey: key };

  // Make sure the public bucket exists; "already exists" is the normal answer and is ignored.
  await fetch(`${base}/storage/v1/bucket`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ id: bucket, name: bucket, public: true }),
  }).catch(() => null);

  const res = await fetch(`${base}/storage/v1/object/upload/sign/${bucket}/${path}`, { method: "POST", headers });
  const data = res.ok ? await res.json().catch(() => null) : null;
  if (typeof data?.url !== "string") {
    return NextResponse.json({ error: "Could not start the upload. Try again." }, { status: 502 });
  }
  return NextResponse.json({
    uploadUrl: `${base}/storage/v1${data.url}`,
    publicUrl: `${base}/storage/v1/object/public/${bucket}/${path}`,
  });
}
