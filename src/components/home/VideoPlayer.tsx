"use client";

import { useEffect, useRef, useState } from "react";
import { Play, TriangleAlert } from "lucide-react";
import type { HomeVideo } from "@/lib/home-videos";
import { embedSrc } from "@/lib/video-source";

/**
 * Plays one video. Only the selected video is mounted, so nothing else downloads.
 * Direct files try muted autoplay and fall back to a play button when the browser blocks it.
 * YouTube / Vimeo get muted autoplay through their own players, which show their own play control.
 */
export function VideoPlayer({ video }: { video: HomeVideo }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);
  const [failed, setFailed] = useState(video.playUrl === null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.play().catch(() => setBlocked(true));
  }, []);

  if (failed || !video.type || !video.playUrl) {
    return (
      <span className="flex h-full w-full flex-col items-center justify-center gap-3 bg-dark-2 px-6 text-center">
        <TriangleAlert aria-hidden="true" className="size-8 text-edge" />
        <span className="text-base font-semibold text-paper">This video is not available right now.</span>
        <span className="text-sm text-ash">Pick another frame below.</span>
      </span>
    );
  }

  if (video.type !== "MP4") {
    return (
      <iframe
        src={embedSrc(video.type, video.playUrl, true)}
        title={video.title}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="h-full w-full border-0"
      />
    );
  }

  return (
    <>
      <video
        ref={ref}
        src={video.playUrl}
        poster={video.posterUrl ?? undefined}
        controls
        muted
        autoPlay
        playsInline
        preload="metadata"
        onPlay={() => setBlocked(false)}
        onError={() => setFailed(true)}
        className="h-full w-full bg-black object-contain"
      />
      {blocked && (
        <button
          type="button"
          onClick={() => ref.current?.play().catch(() => setFailed(true))}
          className="absolute inset-0 flex items-center justify-center bg-dark/40 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-paper"
          aria-label={`Play ${video.title}`}
        >
          <span className="flex size-20 items-center justify-center rounded-full bg-paper">
            <Play aria-hidden="true" className="ml-1 size-9 fill-dark text-dark" />
          </span>
        </button>
      )}
    </>
  );
}
