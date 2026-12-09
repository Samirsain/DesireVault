import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";

export type StorageScope = "private" | "public";

const STORAGE_ROOT = path.join(process.cwd(), "storage");
const PRIVATE_ROOT = path.join(STORAGE_ROOT, "private");
const PUBLIC_ROOT = path.join(STORAGE_ROOT, "public");
const TEMP_CHUNKS_ROOT = path.join(STORAGE_ROOT, "tmp-chunks");

export function getStorageDriver(): "local" | "s3" {
  return process.env.STORAGE_DRIVER === "s3" &&
    Boolean(process.env.S3_BUCKET) &&
    Boolean(process.env.S3_ACCESS_KEY_ID) &&
    Boolean(process.env.S3_SECRET_ACCESS_KEY)
    ? "s3"
    : "local";
}

function getScopeBase(scope: StorageScope): string {
  return scope === "private" ? PRIVATE_ROOT : PUBLIC_ROOT;
}

export function sanitizeStorageKey(key: string): string {
  const normalized = key.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("..") || normalized.includes("\0")) {
    throw new Error("Invalid storage key");
  }
  return normalized;
}

export function resolveSafeLocalPath(scope: StorageScope, key: string): string {
  const base = path.resolve(getScopeBase(scope));
  const cleanKey = sanitizeStorageKey(key);
  const full = path.resolve(base, cleanKey);
  if (full !== base && !full.startsWith(base + path.sep)) {
    throw new Error("Path traversal blocked");
  }
  return full;
}

export async function ensureStorageDirs() {
  await Promise.all([
    fsp.mkdir(path.join(PRIVATE_ROOT, "videos"), { recursive: true }),
    fsp.mkdir(path.join(PRIVATE_ROOT, "thumbnails"), { recursive: true }),
    fsp.mkdir(path.join(PRIVATE_ROOT, "previews"), { recursive: true }),
    fsp.mkdir(path.join(PUBLIC_ROOT, "thumbnails"), { recursive: true }),
    fsp.mkdir(path.join(PUBLIC_ROOT, "previews"), { recursive: true }),
    fsp.mkdir(path.join(PUBLIC_ROOT, "teasers"), { recursive: true }),
    fsp.mkdir(path.join(PUBLIC_ROOT, "brand"), { recursive: true }),
    fsp.mkdir(TEMP_CHUNKS_ROOT, { recursive: true }),
  ]);
}

export async function writeUploadChunk(uploadId: string, chunkIndex: number, data: Buffer) {
  await ensureStorageDirs();
  const cleanId = uploadId.replace(/[^a-zA-Z0-9_-]/g, "");
  const dir = path.join(TEMP_CHUNKS_ROOT, cleanId);
  await fsp.mkdir(dir, { recursive: true });
  await fsp.writeFile(path.join(dir, `chunk-${String(chunkIndex).padStart(6, "0")}`), data);
}

export async function assembleUploadChunks(
  uploadId: string,
  totalChunks: number,
  scope: StorageScope,
  targetKey: string,
  mimeType: string
): Promise<{ sizeBytes: number }> {
  await ensureStorageDirs();
  const cleanId = uploadId.replace(/[^a-zA-Z0-9_-]/g, "");
  const chunkDir = path.join(TEMP_CHUNKS_ROOT, cleanId);

  if (getStorageDriver() === "s3") {
    const buffers: Buffer[] = [];
    for (let i = 0; i < totalChunks; i++) {
      const part = await fsp.readFile(path.join(chunkDir, `chunk-${String(i).padStart(6, "0")}`));
      buffers.push(part);
    }
    const fullBuffer = Buffer.concat(buffers);
    await putObjectS3(`${scope}/${sanitizeStorageKey(targetKey)}`, fullBuffer, mimeType);
    await fsp.rm(chunkDir, { recursive: true, force: true });
    return { sizeBytes: fullBuffer.length };
  }

  const destPath = resolveSafeLocalPath(scope, targetKey);
  await fsp.mkdir(path.dirname(destPath), { recursive: true });

  const writeStream = fs.createWriteStream(destPath);
  let totalBytes = 0;

  try {
    for (let i = 0; i < totalChunks; i++) {
      const chunkPath = path.join(chunkDir, `chunk-${String(i).padStart(6, "0")}`);
      const buf = await fsp.readFile(chunkPath);
      totalBytes += buf.length;
      if (!writeStream.write(buf)) {
        await new Promise<void>((resolve) => writeStream.once("drain", resolve));
      }
    }
    await new Promise<void>((resolve, reject) => {
      writeStream.end(() => resolve());
      writeStream.on("error", reject);
    });
  } finally {
    await fsp.rm(chunkDir, { recursive: true, force: true });
  }

  return { sizeBytes: totalBytes };
}

export async function saveStorageBuffer(
  scope: StorageScope,
  key: string,
  buffer: Buffer,
  mimeType: string
) {
  await ensureStorageDirs();
  const cleanKey = sanitizeStorageKey(key);
  if (getStorageDriver() === "s3") {
    await putObjectS3(`${scope}/${cleanKey}`, buffer, mimeType);
    return;
  }
  const destPath = resolveSafeLocalPath(scope, cleanKey);
  await fsp.mkdir(path.dirname(destPath), { recursive: true });
  await fsp.writeFile(destPath, buffer);
}

export async function deleteStorageKey(scope: StorageScope, key: string | null | undefined) {
  if (!key) return;
  try {
    const cleanKey = sanitizeStorageKey(key);
    if (getStorageDriver() === "s3") {
      await deleteObjectS3(`${scope}/${cleanKey}`);
      return;
    }
    const target = resolveSafeLocalPath(scope, cleanKey);
    await fsp.rm(target, { force: true });
  } catch {
    // Ignore missing files on cleanup
  }
}

export async function moveLocalStorageScope(
  fromScope: StorageScope,
  toScope: StorageScope,
  key: string | null | undefined
) {
  if (!key || fromScope === toScope || getStorageDriver() !== "local") return;
  try {
    const cleanKey = sanitizeStorageKey(key);
    const src = resolveSafeLocalPath(fromScope, cleanKey);
    const dst = resolveSafeLocalPath(toScope, cleanKey);
    await fsp.mkdir(path.dirname(dst), { recursive: true });
    await fsp.rename(src, dst);
  } catch {
    // Ignore if already in destination or missing
  }
}

export async function getStorageFileStat(scope: StorageScope, key: string) {
  const cleanKey = sanitizeStorageKey(key);
  const fullPath = resolveSafeLocalPath(scope, cleanKey);
  const stat = await fsp.stat(fullPath);
  return { fullPath, size: stat.size };
}

function nodeStreamToSafeWebStream(nodeStream: fs.ReadStream): ReadableStream<Uint8Array> {
  let closed = false;
  return new ReadableStream<Uint8Array>({
    start(controller) {
      nodeStream.on("data", (chunk: Buffer | string) => {
        if (closed) return;
        const buf = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
        try {
          controller.enqueue(new Uint8Array(buf));
        } catch {
          closed = true;
          nodeStream.destroy();
        }
      });
      nodeStream.on("end", () => {
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
      nodeStream.on("error", (err) => {
        if (closed) return;
        closed = true;
        try {
          controller.error(err);
        } catch {
          // Already closed
        }
      });
    },
    cancel() {
      closed = true;
      nodeStream.destroy();
    },
  });
}

export async function streamLocalRangeResponse(params: {
  scope: StorageScope;
  key: string;
  rangeHeader: string | null;
  contentType: string;
  cacheControl: string;
}): Promise<Response> {
  const { scope, key, rangeHeader, contentType, cacheControl } = params;
  const { fullPath, size } = await getStorageFileStat(scope, key);

  const baseHeaders = new Headers({
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": cacheControl,
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": "inline",
  });

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (!match) {
      return new Response("Invalid Range", {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    }

    const start = match[1] ? Number.parseInt(match[1], 10) : 0;
    const end = match[2] ? Math.min(Number.parseInt(match[2], 10), size - 1) : size - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= size) {
      return new Response("Range Not Satisfiable", {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    }

    const chunkSize = end - start + 1;
    const nodeStream = fs.createReadStream(fullPath, { start, end });
    const webStream = nodeStreamToSafeWebStream(nodeStream);

    baseHeaders.set("Content-Range", `bytes ${start}-${end}/${size}`);
    baseHeaders.set("Content-Length", String(chunkSize));

    return new Response(webStream, { status: 206, headers: baseHeaders });
  }

  const nodeStream = fs.createReadStream(fullPath);
  const webStream = nodeStreamToSafeWebStream(nodeStream);
  baseHeaders.set("Content-Length", String(size));
  return new Response(webStream, { status: 200, headers: baseHeaders });
}

// --- Pure Node Crypto AWS SigV4 Adapter for S3 / Cloudflare R2 ---

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data).digest();
}

function getS3Config() {
  const endpoint = (process.env.S3_ENDPOINT || "https://s3.amazonaws.com").replace(/\/+$/, "");
  const region = process.env.S3_REGION || "auto";
  const bucket = process.env.S3_BUCKET || "";
  const accessKeyId = process.env.S3_ACCESS_KEY_ID || "";
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY || "";
  const cdnBaseUrl = (process.env.CDN_BASE_URL || "").replace(/\/+$/, "");
  return { endpoint, region, bucket, accessKeyId, secretAccessKey, cdnBaseUrl };
}

function getSigningKey(secretKey: string, dateStamp: string, region: string, service: string): Buffer {
  const kDate = hmacSha256(`AWS4${secretKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  return hmacSha256(kService, "aws4_request");
}

export function createPresignedS3GetUrl(fullKey: string, expiresSeconds = 600): string {
  const { endpoint, region, bucket, accessKeyId, secretAccessKey, cdnBaseUrl } = getS3Config();
  const cleanKey = sanitizeStorageKey(fullKey);
  if (cdnBaseUrl && cleanKey.startsWith("public/")) {
    return `${cdnBaseUrl}/${cleanKey}`;
  }

  const targetUrl = new URL(`${endpoint}/${bucket}/${cleanKey}`);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;

  targetUrl.searchParams.set("X-Amz-Algorithm", "AWS4-HMAC-SHA256");
  targetUrl.searchParams.set("X-Amz-Credential", `${accessKeyId}/${credentialScope}`);
  targetUrl.searchParams.set("X-Amz-Date", amzDate);
  targetUrl.searchParams.set("X-Amz-Expires", String(expiresSeconds));
  targetUrl.searchParams.set("X-Amz-SignedHeaders", "host");

  const sortedQuery = Array.from(targetUrl.searchParams.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");

  const canonicalRequest = [
    "GET",
    targetUrl.pathname,
    sortedQuery,
    `host:${targetUrl.host}\n`,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = getSigningKey(secretAccessKey, dateStamp, region, "s3");
  const signature = crypto.createHmac("sha256", signingKey).update(stringToSign).digest("hex");
  targetUrl.searchParams.set("X-Amz-Signature", signature);
  return targetUrl.toString();
}

async function signedS3Request(
  method: "PUT" | "DELETE",
  fullKey: string,
  body?: Buffer,
  contentType?: string
) {
  const { endpoint, region, bucket, accessKeyId, secretAccessKey } = getS3Config();
  const targetUrl = new URL(`${endpoint}/${bucket}/${sanitizeStorageKey(fullKey)}`);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body ?? Buffer.alloc(0));
  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;

  const headers: Record<string, string> = {
    host: targetUrl.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (contentType) headers["content-type"] = contentType;

  const sortedHeaders = Object.keys(headers).sort();
  const canonicalHeaders = sortedHeaders.map((k) => `${k}:${headers[k]}\n`).join("");
  const signedHeaders = sortedHeaders.join(";");

  const canonicalRequest = [
    method,
    targetUrl.pathname,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = getSigningKey(secretAccessKey, dateStamp, region, "s3");
  const signature = crypto.createHmac("sha256", signingKey).update(stringToSign).digest("hex");

  const authHeader = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(targetUrl.toString(), {
    method,
    headers: {
      ...headers,
      Authorization: authHeader,
    },
    body: body ? new Uint8Array(body) : undefined,
  });

  if (!res.ok) {
    throw new Error(`S3 ${method} failed with status ${res.status}`);
  }
}

export async function putObjectS3(fullKey: string, body: Buffer, contentType: string) {
  await signedS3Request("PUT", fullKey, body, contentType);
}

export async function deleteObjectS3(fullKey: string) {
  await signedS3Request("DELETE", fullKey);
}

export function inferMimeFromExt(key: string): string {
  const ext = path.extname(key).toLowerCase();
  switch (ext) {
    case ".mp4":
      return "video/mp4";
    case ".webm":
      return "video/webm";
    case ".mov":
      return "video/quicktime";
    case ".m4v":
      return "video/x-m4v";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}
