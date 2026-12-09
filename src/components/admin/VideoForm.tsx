"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Film,
  ImagePlus,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { Progress } from "@/components/ui/progress";
import { calculateDiscountPercent, formatBytes, slugify } from "@/lib/format";

export interface VideoFormInitialData {
  id: string;
  slug: string;
  title: string;
  eyebrow: string;
  headline: string | null;
  description: string;
  ctaText: string | null;
  promoBanner: string | null;
  originalPricePaise: number;
  discountedPricePaise: number;
  currency: string;
  durationSeconds: number;
  quality: string;
  category: string;
  tags: string[];
  thumbnailKey: string;
  safeTeaserKey: string | null;
  previewClipKey: string | null;
  previewDurationSec: number;
  fullVideoKey: string;
  fullVideoMime: string;
  fullVideoSizeBytes: number;
  isAdultRestricted: boolean;
  contentAdvisory: string | null;
  isEnabled: boolean;
}

interface VideoFormProps {
  mode: "create" | "edit";
  initial?: VideoFormInitialData;
  defaultCurrency: string;
  defaultPreviewSec: number;
}

const CHUNK_SIZE = 2 * 1024 * 1024;

export function VideoForm({
  mode,
  initial,
  defaultCurrency,
  defaultPreviewSec,
}: VideoFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initial?.title || "");
  const [slug, setSlug] = useState(initial?.slug || "");
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [eyebrow, setEyebrow] = useState(initial?.eyebrow || "EXCLUSIVE PREMIUM CONTENT");
  const [headline, setHeadline] = useState(initial?.headline || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [ctaText, setCtaText] = useState(initial?.ctaText || "");
  const [promoBanner, setPromoBanner] = useState(initial?.promoBanner || "");

  const [originalPrice, setOriginalPrice] = useState(
    initial ? String(initial.originalPricePaise / 100) : "999"
  );
  const [discountedPrice, setDiscountedPrice] = useState(
    initial ? String(initial.discountedPricePaise / 100) : "499"
  );
  const [currency, setCurrency] = useState(initial?.currency || defaultCurrency || "INR");
  const [durationSeconds, setDurationSeconds] = useState(
    initial ? String(initial.durationSeconds) : "900"
  );
  const [previewDurationSec, setPreviewDurationSec] = useState(
    initial ? String(initial.previewDurationSec) : String(defaultPreviewSec || 30)
  );
  const [quality, setQuality] = useState(initial?.quality || "FULL_HD");
  const [category, setCategory] = useState(initial?.category || "Exclusive Vault");
  const [tags, setTags] = useState<string[]>(initial?.tags || ["Exclusive", "Private Release"]);
  const [tagInput, setTagInput] = useState("");

  const [isAdultRestricted, setIsAdultRestricted] = useState(
    initial?.isAdultRestricted ?? false
  );
  const [contentAdvisory, setContentAdvisory] = useState(
    initial?.contentAdvisory || "18+ Mature Themes · Intended Exclusively for Adults"
  );
  const [isEnabled, setIsEnabled] = useState(initial?.isEnabled ?? true);

  const [fullVideoKey, setFullVideoKey] = useState(initial?.fullVideoKey || "");
  const [fullVideoMime, setFullVideoMime] = useState(initial?.fullVideoMime || "video/mp4");
  const [fullVideoSizeBytes, setFullVideoSizeBytes] = useState(
    initial?.fullVideoSizeBytes || 0
  );
  const [thumbnailKey, setThumbnailKey] = useState(initial?.thumbnailKey || "");
  const [safeTeaserKey, setSafeTeaserKey] = useState(initial?.safeTeaserKey || "");
  const [previewClipKey, setPreviewClipKey] = useState(initial?.previewClipKey || "");

  const [videoUploadPct, setVideoUploadPct] = useState<number | null>(null);
  const [previewUploadPct, setPreviewUploadPct] = useState<number | null>(null);
  const [thumbUploading, setThumbUploading] = useState(false);
  const [teaserUploading, setTeaserUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const origPaise = Math.round((Number.parseFloat(originalPrice) || 0) * 100);
  const discPaise = Math.round((Number.parseFloat(discountedPrice) || 0) * 100);
  const discountPct = calculateDiscountPercent(origPaise, discPaise);

  function handleTitleChange(val: string) {
    setTitle(val);
    if (!slugEdited) {
      setSlug(slugify(val));
    }
  }

  function addTag() {
    const clean = tagInput.trim().replace(/^#/, "");
    if (!clean) return;
    if (!tags.includes(clean) && tags.length < 15) {
      setTags([...tags, clean]);
    }
    setTagInput("");
  }

  function detectVideoDuration(file: File) {
    try {
      const url = URL.createObjectURL(file);
      const v = document.createElement("video");
      v.preload = "metadata";
      v.onloadedmetadata = () => {
        if (Number.isFinite(v.duration) && v.duration > 1) {
          setDurationSeconds(String(Math.round(v.duration)));
        }
        URL.revokeObjectURL(url);
      };
      v.onerror = () => URL.revokeObjectURL(url);
      v.src = url;
    } catch {
      // Ignore if browser cannot decode metadata
    }
  }

  async function uploadChunkedFile(
    file: File,
    kind: "VIDEO" | "PREVIEW",
    onProgress: (pct: number) => void
  ) {
    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
    const initRes = await fetch("/api/admin/upload/init", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        filename: file.name,
        mimeType: file.type || "video/mp4",
        totalSize: file.size,
        totalChunks,
        isAdultRestricted,
      }),
    });
    if (!initRes.ok) {
      const err = await initRes.json();
      throw new Error(err.error || "Upload initialization failed");
    }
    const { uploadId } = (await initRes.json()) as { uploadId: string };

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const blob = file.slice(start, end);

      const fd = new FormData();
      fd.append("uploadId", uploadId);
      fd.append("chunkIndex", String(i));
      fd.append("chunk", blob, file.name);

      const chunkRes = await fetch("/api/admin/upload/chunk", {
        method: "POST",
        body: fd,
      });
      if (!chunkRes.ok) {
        throw new Error(`Chunk ${i + 1}/${totalChunks} failed`);
      }
      onProgress(Math.round(((i + 1) / totalChunks) * 95));
    }

    const completeRes = await fetch("/api/admin/upload/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uploadId, isAdultRestricted }),
    });
    if (!completeRes.ok) {
      throw new Error("Failed to assemble uploaded video");
    }
    const done = (await completeRes.json()) as {
      storageKey: string;
      mimeType: string;
      sizeBytes: number;
    };
    onProgress(100);
    return done;
  }

  async function handleFullVideoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    detectVideoDuration(file);
    setVideoUploadPct(2);
    try {
      const res = await uploadChunkedFile(file, "VIDEO", setVideoUploadPct);
      setFullVideoKey(res.storageKey);
      setFullVideoMime(res.mimeType || "video/mp4");
      setFullVideoSizeBytes(res.sizeBytes);
      toast.success("Master video uploaded securely to private vault");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Video upload failed");
      setVideoUploadPct(null);
    }
  }

  async function handlePreviewVideoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUploadPct(2);
    try {
      const res = await uploadChunkedFile(file, "PREVIEW", setPreviewUploadPct);
      setPreviewClipKey(res.storageKey);
      toast.success("Preview clip uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Preview clip upload failed");
      setPreviewUploadPct(null);
    }
  }

  async function handleDirectImageUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "THUMBNAIL" | "TEASER"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (kind === "THUMBNAIL") setThumbUploading(true);
    else setTeaserUploading(true);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", kind);
      fd.append("isAdultRestricted", String(kind === "THUMBNAIL" ? isAdultRestricted : false));

      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      if (kind === "THUMBNAIL") setThumbnailKey(data.storageKey);
      else setSafeTeaserKey(data.storageKey);
      toast.success(`${kind === "THUMBNAIL" ? "Thumbnail" : "SFW Teaser"} uploaded`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      if (kind === "THUMBNAIL") setThumbUploading(false);
      else setTeaserUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullVideoKey) {
      toast.error("Please upload the master full video file");
      return;
    }
    if (!thumbnailKey) {
      toast.error("Please upload a video thumbnail");
      return;
    }
    if (discPaise > origPaise) {
      toast.error("Discounted price cannot exceed original price");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        slug: slug || slugify(title),
        eyebrow,
        headline: headline.trim() || null,
        description,
        ctaText: ctaText.trim() || null,
        promoBanner: promoBanner.trim() || null,
        originalPricePaise: origPaise,
        discountedPricePaise: discPaise,
        currency,
        durationSeconds: Math.max(1, Number.parseInt(durationSeconds, 10) || 60),
        previewDurationSec: Math.max(5, Number.parseInt(previewDurationSec, 10) || 30),
        quality,
        category,
        tags,
        thumbnailKey,
        safeTeaserKey: safeTeaserKey || null,
        previewClipKey: previewClipKey || null,
        fullVideoKey,
        fullVideoMime,
        fullVideoSizeBytes,
        isAdultRestricted,
        contentAdvisory: isAdultRestricted ? contentAdvisory : null,
        isEnabled,
      };

      const endpoint =
        mode === "create" ? "/api/admin/videos" : `/api/admin/videos/${initial!.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save video");
      }

      toast.success(
        mode === "create"
          ? `Published! Landing page ready at /watch/${data.video.slug}`
          : "Video updated"
      );
      router.push("/admin/videos");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save video");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl">
      <VStack gap={6}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <VStack gap={1}>
            <Link
              href="/admin/videos"
              className="inline-flex items-center gap-1.5 text-xs text-[#615459] hover:text-[#1A1417]"
            >
              <ArrowLeft className="size-3.5" /> Back to Video Vault
            </Link>
            <Heading level={1} type="display-2">
              {mode === "create" ? "Upload New Premium Video" : `Edit: ${initial?.title}`}
            </Heading>
          </VStack>

          <Card padding={3} elevation="low">
            <Switch label="Live & Selling" value={isEnabled} onChange={setIsEnabled} />
          </Card>
        </div>

        {/* Section 1: Media Files */}
        <Card padding={5} elevation="low" width="100%">
          <VStack gap={4}>
            <VStack gap={1}>
              <HStack gap={2} vAlign="center">
                <UploadCloud className="size-5 text-[#9E2248]" />
                <Heading level={2} type="display-3">
                  1. Video & Media Assets
                </Heading>
              </HStack>
              <Text size="sm" color="secondary">
                Master videos are uploaded in resilient chunks to private encrypted storage and
                never exposed publicly.
              </Text>
            </VStack>

            <div className="rounded-2xl border border-dashed border-black/20 bg-[#FAF7F5] p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <Text size="sm" weight="semibold">
                    Master Full Video File *
                  </Text>
                  <Text size="sm" color="secondary">
                    MP4, WebM, or MOV · Chunked upload supports large HD / 4K releases.
                  </Text>
                </div>
                <label className="inline-flex items-center gap-2 rounded-xl dv-cta-gradient px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:brightness-110 transition">
                  <Film className="size-4" />
                  {fullVideoKey ? "Replace Master Video" : "Select Video File"}
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleFullVideoFile}
                    className="hidden"
                  />
                </label>
              </div>

              {videoUploadPct !== null && (
                <div className="space-y-1.5">
                  <Progress value={videoUploadPct} className="h-2" />
                  <p className="text-[11px] text-[#615459] tabular-nums">
                    Uploading to private vault: {videoUploadPct}%
                  </p>
                </div>
              )}

              {fullVideoKey && (
                <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span className="truncate font-mono">{fullVideoKey}</span>
                  {fullVideoSizeBytes > 0 && (
                    <span className="text-[#615459] shrink-0">
                      ({formatBytes(fullVideoSizeBytes)})
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-black/10 bg-[#FAF7F5] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Text size="sm" weight="semibold">
                      Thumbnail Image *
                    </Text>
                    <p className="text-[11px] text-[#615459]">16:9 high-res JPG/PNG/WebP</p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-black/5">
                    {thumbUploading ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="size-3.5" />
                    )}
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDirectImageUpload(e, "THUMBNAIL")}
                      className="hidden"
                    />
                  </label>
                </div>
                {thumbnailKey && (
                  <p className="text-[11px] text-emerald-700 font-mono truncate flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 shrink-0" /> {thumbnailKey}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-black/10 bg-[#FAF7F5] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Text size="sm" weight="semibold">
                      Preview Clip (Optional)
                    </Text>
                    <p className="text-[11px] text-[#615459]">Short teaser MP4 shown before unlock</p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-black/5">
                    <Film className="size-3.5" />
                    Upload Clip
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handlePreviewVideoFile}
                      className="hidden"
                    />
                  </label>
                </div>
                {previewUploadPct !== null && <Progress value={previewUploadPct} className="h-1.5" />}
                {previewClipKey && (
                  <p className="text-[11px] text-emerald-700 font-mono truncate flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 shrink-0" /> {previewClipKey}
                  </p>
                )}
              </div>
            </div>
          </VStack>
        </Card>

        {/* Section 2: Landing Page Details & Sales Copy */}
        <Card padding={5} elevation="low" width="100%">
          <VStack gap={4}>
            <HStack gap={2} vAlign="center">
              <Sparkles className="size-5 text-[#9E2248]" />
              <Heading level={2} type="display-3">
                2. Landing Page Copy & URL
              </Heading>
            </HStack>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextInput
                label="Video Title"
                isRequired
                value={title}
                onChange={handleTitleChange}
                placeholder="e.g. Velvet Noir: After Hours Director's Cut"
                width="100%"
              />
              <TextInput
                label="Unique Landing Page Slug"
                description={`Public URL: /watch/${slug || "video-name"}`}
                value={slug}
                onChange={(val) => {
                  setSlugEdited(true);
                  setSlug(slugify(val));
                }}
                placeholder="video-name"
                width="100%"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextInput
                label="Eyebrow Label"
                value={eyebrow}
                onChange={setEyebrow}
                width="100%"
              />
              <TextInput
                label="Promotional Offer Banner"
                isOptional
                value={promoBanner}
                onChange={setPromoBanner}
                placeholder="e.g. LIMITED-TIME SPECIAL OFFER — 50% OFF"
                width="100%"
              />
            </div>

            <TextInput
              label="Custom Hero Headline"
              isOptional
              value={headline}
              onChange={setHeadline}
              placeholder="Unlock the Complete Experience"
              width="100%"
            />

            <TextArea
              label="Sales Description"
              isRequired
              value={description}
              onChange={setDescription}
              rows={4}
              placeholder="Describe what makes this exclusive release unmissable..."
              width="100%"
            />

            <TextInput
              label="Custom CTA Button Text"
              isOptional
              value={ctaText}
              onChange={setCtaText}
              placeholder="UNLOCK FULL VIDEO NOW"
              width="100%"
            />
          </VStack>
        </Card>

        {/* Section 3: Pricing, Specs & Tags */}
        <Card padding={5} elevation="low" width="100%">
          <VStack gap={4}>
            <Heading level={2} type="display-3">
              3. Pricing, Quality & Metadata
            </Heading>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Selector
                label="Currency"
                value={currency}
                onChange={(val) => setCurrency(val || "INR")}
                options={[
                  { value: "INR", label: "INR (₹)" },
                  { value: "USD", label: "USD ($)" },
                ]}
                width="100%"
              />
              <TextInput
                label="Original Price"
                inputMode="decimal"
                value={originalPrice}
                onChange={setOriginalPrice}
                isRequired
                width="100%"
              />
              <TextInput
                label={`Selling Price ${discountPct > 0 ? `(${discountPct}% OFF)` : ""}`}
                inputMode="decimal"
                value={discountedPrice}
                onChange={setDiscountedPrice}
                isRequired
                width="100%"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <TextInput
                label="Duration (Seconds)"
                inputMode="numeric"
                value={durationSeconds}
                onChange={setDurationSeconds}
                isRequired
                width="100%"
              />
              <TextInput
                label="Preview Limit (Sec)"
                inputMode="numeric"
                value={previewDurationSec}
                onChange={setPreviewDurationSec}
                width="100%"
              />
              <Selector
                label="Video Quality"
                value={quality}
                onChange={(val) => setQuality(val || "FULL_HD")}
                options={[
                  { value: "HD", label: "HD (720p)" },
                  { value: "FULL_HD", label: "Full HD (1080p)" },
                  { value: "4K", label: "4K Ultra HD" },
                ]}
                width="100%"
              />
              <TextInput
                label="Category"
                value={category}
                onChange={setCategory}
                isRequired
                width="100%"
              />
            </div>

            <VStack gap={2}>
              <HStack gap={2} vAlign="end">
                <div className="flex-1">
                  <TextInput
                    label="Premium Content Tags"
                    value={tagInput}
                    onChange={setTagInput}
                    onEnter={addTag}
                    placeholder="Add a tag and press Enter"
                    width="100%"
                  />
                </div>
                <Button
                  variant="secondary"
                  size="md"
                  icon={<Plus className="size-4" />}
                  label="Add"
                  onClick={addTag}
                />
              </HStack>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tags.map((t) => (
                  <Token
                    key={t}
                    size="sm"
                    label={`#${t}`}
                    onRemove={() => setTags(tags.filter((item) => item !== t))}
                  />
                ))}
              </div>
            </VStack>
          </VStack>
        </Card>

        {/* Section 4: 18+ Age Compliance */}
        <Card padding={5} elevation="low" width="100%">
          <VStack gap={4}>
            <div className="flex items-start justify-between gap-4">
              <VStack gap={1}>
                <HStack gap={2} vAlign="center">
                  <ShieldAlert className="size-5 text-[#9E2248]" />
                  <Heading level={2} type="display-3">
                    4. 18+ Adult Content Restriction
                  </Heading>
                </HStack>
                <Text size="sm" color="secondary">
                  When enabled, thumbnails and previews are hidden server-side behind verified DOB
                  age confirmation.
                </Text>
              </VStack>
              <Switch
                label="18+ Restricted"
                isLabelHidden
                value={isAdultRestricted}
                onChange={setIsAdultRestricted}
              />
            </div>

            {isAdultRestricted && (
              <VStack gap={4}>
                <TextInput
                  label="Viewer Advisory & Classification"
                  value={contentAdvisory}
                  onChange={setContentAdvisory}
                  width="100%"
                />

                <div className="rounded-xl border border-black/10 bg-[#FAF7F5] p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <Text size="sm" weight="medium">
                      Safe / SFW Teaser Poster (Optional)
                    </Text>
                    <p className="text-[11px] text-[#615459]">
                      Public-safe graphic shown on catalog cards before 18+ verification.
                    </p>
                    {safeTeaserKey && (
                      <p className="text-[11px] text-emerald-700 font-mono mt-1">
                        {safeTeaserKey}
                      </p>
                    )}
                  </div>
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs font-medium cursor-pointer">
                    {teaserUploading ? <Loader2 className="size-3.5 animate-spin" /> : "Upload SFW"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDirectImageUpload(e, "TEASER")}
                      className="hidden"
                    />
                  </label>
                </div>
              </VStack>
            )}
          </VStack>
        </Card>

        <HStack gap={3} hAlign="end">
          <Button as={Link} href="/admin/videos" variant="secondary" size="lg" label="Cancel" />
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={saving}
            label={
              saving
                ? "Saving..."
                : mode === "create"
                  ? "Publish & Generate Landing Page"
                  : "Save Changes"
            }
          />
        </HStack>
      </VStack>
    </form>
  );
}
