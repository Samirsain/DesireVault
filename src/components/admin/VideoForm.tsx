"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Switch } from "@astryxdesign/core/Switch";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { formatDuration, parseDuration, parseVideoSource } from "@/lib/video-source";

export interface VideoFormValues {
  id?: string;
  title: string;
  description: string | null;
  sourceUrl: string;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  isActive: boolean;
}

const TYPE_LABEL = { MP4: "Direct video file", YOUTUBE: "YouTube video", VIMEO: "Vimeo video" } as const;

export function VideoForm({ initial }: { initial?: VideoFormValues }) {
  const router = useRouter();
  const editing = Boolean(initial?.id);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [sourceUrl, setSourceUrl] = useState(initial?.sourceUrl ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(initial?.thumbnailUrl ?? "");
  const [duration, setDuration] = useState(formatDuration(initial?.durationSeconds));
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const source = useMemo(() => (sourceUrl.trim() ? parseVideoSource(sourceUrl) : null), [sourceUrl]);
  const durationSeconds = parseDuration(duration);
  const durationInvalid = Number.isNaN(durationSeconds);

  async function upload(next: File | File[] | null) {
    const picked = Array.isArray(next) ? next[0] ?? null : next;
    setFile(picked);
    if (!picked) return;
    setUploading(true);
    const body = new FormData();
    body.append("file", picked);
    const res = await fetch("/api/admin/thumbnail", { method: "POST", body }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setUploading(false);
    if (res?.ok && data?.url) {
      setThumbnailUrl(data.url);
      toast.success("Thumbnail uploaded");
    } else {
      toast.error(data?.error || "Upload failed");
      setFile(null);
    }
  }

  // The file goes from the browser straight to Supabase Storage; the server only signs the upload.
  async function uploadVideo(next: File | File[] | null) {
    const picked = Array.isArray(next) ? next[0] ?? null : next;
    setVideoFile(picked);
    if (!picked) return;
    setUploadingVideo(true);
    try {
      const res = await fetch("/api/admin/video-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: picked.type }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not start the upload.");
      const put = await fetch(data.uploadUrl, { method: "PUT", headers: { "Content-Type": picked.type }, body: picked });
      if (!put.ok) {
        throw new Error(
          put.status === 413
            ? "This video is larger than your storage plan allows (50 MB on the Supabase free plan). Upload a shorter or compressed preview."
            : "The video could not be uploaded. Try again."
        );
      }
      setSourceUrl(data.publicUrl);
      toast.success("Video uploaded. Save to publish it.");
    } catch (err) {
      toast.error((err as Error).message);
      setVideoFile(null);
    } finally {
      setUploadingVideo(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!source?.ok) return setError(source ? source.error : "Add a video link.");
    if (durationInvalid) return setError("Write the length as minutes:seconds, for example 4:30.");
    setSaving(true);
    const payload = {
      title,
      description: description || null,
      sourceUrl: sourceUrl.trim(),
      thumbnailUrl: thumbnailUrl.trim() || null,
      durationSeconds,
      isActive,
    };
    const res = await fetch(editing ? `/api/admin/videos/${initial!.id}` : "/api/admin/videos", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSaving(false);
    if (!res?.ok) return setError(data?.error || "Could not save the video.");
    if (data.warning) toast.warning(data.warning);
    toast.success(editing ? "Video updated" : "Video added");
    router.push("/admin");
    router.refresh();
  }

  const preview = thumbnailUrl.trim() || (source?.ok ? source.posterUrl : null);

  return (
    <form onSubmit={save}>
      <VStack gap={5} maxWidth={760}>
        <Heading level={1}>{editing ? "Edit video" : "Add video"}</Heading>
        {error && <Banner status="error" title={error} container="section" />}

        <Card padding={6}>
          <VStack gap={5}>
            <TextInput label="Title" value={title} onChange={setTitle} isRequired width="100%" />
            <TextArea
              label="Description (optional)"
              value={description}
              onChange={setDescription}
              rows={3}
            />
            <TextInput
              type="url"
              label="Video link"
              description="Upload a preview file below, or paste a direct video file (.mp4, .webm), YouTube or Vimeo link."
              placeholder="https://…"
              value={sourceUrl}
              onChange={setSourceUrl}
              isRequired
              width="100%"
              status={
                source
                  ? source.ok
                    ? { type: "success", message: `${TYPE_LABEL[source.type]} detected` }
                    : { type: "error", message: source.error }
                  : undefined
              }
            />
            <FileInput
              label="Upload preview video"
              description="MP4, WebM or MOV. Keep previews short: they autoplay on the homepage."
              accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
              value={videoFile}
              onChange={uploadVideo}
              isLoading={uploadingVideo}
              isDisabled={uploadingVideo}
            />
            <TextInput
              label="Length (optional)"
              description="Minutes:seconds, for example 4:30."
              placeholder="4:30"
              value={duration}
              onChange={setDuration}
              status={durationInvalid ? { type: "error", message: "Use minutes:seconds, like 4:30" } : undefined}
            />
          </VStack>
        </Card>

        <Card padding={6}>
          <VStack gap={4}>
            <Heading level={2}>Thumbnail</Heading>
            <TextInput
              type="url"
              label="Image link"
              description={
                source?.ok && source.type === "YOUTUBE"
                  ? "Leave empty to use the YouTube thumbnail."
                  : "Paste an image link, or upload an image below."
              }
              placeholder="https://…"
              value={thumbnailUrl}
              onChange={setThumbnailUrl}
              width="100%"
            />
            <FileInput
              label="Upload image"
              description="JPG, PNG or WebP, up to 5 MB."
              accept="image/jpeg,image/png,image/webp"
              value={file}
              onChange={upload}
              isDisabled={uploading}
            />
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Thumbnail preview" className="aspect-video w-72 rounded-lg object-cover" />
            )}
          </VStack>
        </Card>

        <Card padding={6}>
          <Switch
            label="Show this video on the site"
            description="Hidden videos stay in the admin panel but never appear on the homepage."
            value={isActive}
            onChange={setIsActive}
          />
        </Card>

        <HStack gap={3}>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={saving}
            isDisabled={uploading || uploadingVideo}
            label={editing ? "Save changes" : "Add video"}
          />
          <Button as={Link} href="/admin" variant="secondary" size="lg" label="Cancel" />
        </HStack>
      </VStack>
    </form>
  );
}
