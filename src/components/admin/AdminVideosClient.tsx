"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { formatDuration, parseVideoSource } from "@/lib/video-source";

export type AdminVideo = {
  id: string;
  title: string;
  sourceUrl: string;
  sourceType: string;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  isActive: boolean;
  isFeatured: boolean;
  homeSlot: number | null;
  displayOrder: number;
}

const SLOT_OPTIONS = [
  { value: "none", label: "Not on homepage" },
  { value: "1", label: "Card 1" },
  { value: "2", label: "Card 2" },
  { value: "3", label: "Card 3" },
  { value: "4", label: "Card 4" },
];

const TYPE_LABEL: Record<string, string> = { MP4: "Video file", YOUTUBE: "YouTube", VIMEO: "Vimeo" };

async function send(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

export function AdminVideosClient({ initial }: { initial: AdminVideo[] }) {
  const [videos, setVideos] = useState(initial);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  async function reload() {
    const data = await send("/api/admin/videos", "GET");
    setVideos(data.videos);
  }

  async function update(id: string, patch: Record<string, unknown>, message: string) {
    try {
      await send(`/api/admin/videos/${id}`, "PATCH", patch);
      await reload();
      toast.success(message);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function move(index: number, delta: number) {
    const next = [...videos];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setVideos(next);
    try {
      await send("/api/admin/videos/reorder", "POST", { ids: next.map((v) => v.id) });
    } catch (e) {
      toast.error((e as Error).message);
      await reload();
    }
  }

  async function remove(id: string) {
    try {
      await send(`/api/admin/videos/${id}`, "DELETE");
      setVideos((list) => list.filter((v) => v.id !== id));
      setConfirmDelete(null);
      toast.success("Video deleted");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <VStack gap={5}>
      <HStack gap={3} vAlign="center" className="justify-between">
        <VStack gap={1}>
          <Heading level={1}>Videos</Heading>
          <Text color="secondary">
            Choose the featured video and the four homepage cards. Hidden videos never appear on the site.
          </Text>
        </VStack>
        <Button as={Link} href="/admin/videos/new" variant="primary" label="Add video" />
      </HStack>

      <Table
        data={videos}
        idKey="id"
        hasHover
        emptyState={
          <EmptyState
            title="No videos yet"
            description="Add a video link (MP4, YouTube or Vimeo) to start building the homepage."
          />
        }
        columns={[
          {
            key: "order",
            header: "Order",
            width: { type: "pixel", value: 96 },
            renderCell: (v: AdminVideo) => {
              const index = videos.findIndex((x) => x.id === v.id);
              return (
                <HStack gap={1}>
                  <Button
                    variant="ghost"
                    size="sm"
                    isIconOnly
                    icon={<ArrowUp className="size-4" />}
                    label={`Move ${v.title} up`}
                    isDisabled={index === 0}
                    onClick={() => move(index, -1)}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    isIconOnly
                    icon={<ArrowDown className="size-4" />}
                    label={`Move ${v.title} down`}
                    isDisabled={index === videos.length - 1}
                    onClick={() => move(index, 1)}
                  />
                </HStack>
              );
            },
          },
          {
            key: "title",
            header: "Video",
            renderCell: (v: AdminVideo) => {
              const linkOk = parseVideoSource(v.sourceUrl).ok;
              return (
                <HStack gap={3} vAlign="center">
                  {v.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={v.thumbnailUrl} alt="" className="h-9 w-16 shrink-0 rounded object-cover" />
                  ) : (
                    <span className="block h-9 w-16 shrink-0 rounded bg-black/10" />
                  )}
                  <VStack gap={1}>
                    <Link href={`/admin/videos/${v.id}/edit`} className="font-semibold hover:underline">
                      {v.title}
                    </Link>
                    <HStack gap={2}>
                      <Badge label={TYPE_LABEL[v.sourceType] ?? v.sourceType} />
                      {v.isFeatured && <Badge variant="purple" label="Featured" />}
                      {!linkOk && <Badge variant="error" label="Link problem" />}
                    </HStack>
                  </VStack>
                </HStack>
              );
            },
          },
          {
            key: "duration",
            header: "Length",
            width: { type: "pixel", value: 80 },
            renderCell: (v: AdminVideo) => (
              <Text hasTabularNumbers>{formatDuration(v.durationSeconds) || "—"}</Text>
            ),
          },
          {
            key: "active",
            header: "On site",
            width: { type: "pixel", value: 110 },
            renderCell: (v: AdminVideo) => (
              <Switch
                label="Show"
                value={v.isActive}
                onChange={(on) => update(v.id, { isActive: on }, on ? "Video is now visible" : "Video hidden")}
              />
            ),
          },
          {
            key: "home",
            header: "Homepage",
            width: { type: "pixel", value: 260 },
            renderCell: (v: AdminVideo) => (
              <HStack gap={2} vAlign="center">
                <Selector
                  label="Homepage card"
                  options={SLOT_OPTIONS}
                  value={v.homeSlot ? String(v.homeSlot) : "none"}
                  onChange={(value) =>
                    update(
                      v.id,
                      { homeSlot: value && value !== "none" ? Number(value) : null },
                      value && value !== "none" ? `Set as card ${value}` : "Removed from homepage cards"
                    )
                  }
                />
                {!v.isFeatured && (
                  <Button
                    variant="secondary"
                    size="sm"
                    label="Feature"
                    onClick={() => update(v.id, { isFeatured: true }, "Featured video updated")}
                  />
                )}
              </HStack>
            ),
          },
          {
            key: "actions",
            header: "",
            width: { type: "pixel", value: 170 },
            renderCell: (v: AdminVideo) => (
              <HStack gap={1}>
                <Button
                  as={Link}
                  href={`/admin/videos/${v.id}/edit`}
                  variant="ghost"
                  size="sm"
                  icon={<Pencil className="size-3.5" />}
                  label="Edit"
                />
                {confirmDelete === v.id ? (
                  <Button variant="destructive" size="sm" label="Confirm" onClick={() => remove(v.id)} />
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    isIconOnly
                    icon={<Trash2 className="size-4" />}
                    label={`Delete ${v.title}`}
                    onClick={() => setConfirmDelete(v.id)}
                  />
                )}
              </HStack>
            ),
          },
        ]}
      />
    </VStack>
  );
}
