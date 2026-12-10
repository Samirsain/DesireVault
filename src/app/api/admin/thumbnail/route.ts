import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";

const MAX_BYTES = 5 * 1024 * 1024;

// Identify the image by its first bytes, not the client-supplied name or type.
function sniffImage(bytes: Uint8Array): { ext: string; mime: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { ext: "png", mime: "image/png" };
  }
  const head = new TextDecoder().decode(bytes.slice(0, 12));
  if (head.startsWith("RIFF") && head.slice(8, 12) === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const base = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_THUMBNAIL_BUCKET || "thumbnails";
  if (!base || !key) {
    return NextResponse.json(
      { error: "Image upload is not set up yet. Paste an image link instead." },
      { status: 501 }
    );
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "The image must be under 5 MB." }, { status: 400 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return NextResponse.json({ error: "Upload a JPG, PNG or WebP image." }, { status: 400 });

  const path = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${kind.ext}`;
  const headers = { Authorization: `Bearer ${key}`, apikey: key };
  const upload = () =>
    fetch(`${base}/storage/v1/object/${bucket}/${path}`, {
      method: "POST",
      headers: { ...headers, "Content-Type": kind.mime, "x-upsert": "false" },
      body: bytes,
    });

  let res = await upload();
  if (!res.ok && /bucket not found/i.test(await res.clone().text())) {
    // First upload on a fresh project: create the public thumbnails bucket, then retry.
    await fetch(`${base}/storage/v1/bucket`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ id: bucket, name: bucket, public: true }),
    });
    res = await upload();
  }
  if (!res.ok) {
    return NextResponse.json({ error: "The image could not be uploaded. Try again." }, { status: 502 });
  }
  return NextResponse.json({ url: `${base}/storage/v1/object/public/${bucket}/${path}` });
}
