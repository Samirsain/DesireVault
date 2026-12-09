"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, Play, Sparkles, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDuration, qualityLabel } from "@/lib/format";

interface PreviewPlayerProps {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  previewUrl: string | null;
  durationSeconds: number;
  previewDurationSec: number;
  quality: string;
  ctaText: string;
  onUnlockClick: () => void;
  onPreviewPlay?: () => void;
}

export function PreviewPlayer({
  title,
  thumbnailUrl,
  previewUrl,
  durationSeconds,
  previewDurationSec,
  quality,
  ctaText,
  onUnlockClick,
  onPreviewPlay,
}: PreviewPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [previewEnded, setPreviewEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const onTimeUpdate = () => {
      setElapsed(el.currentTime);
      if (el.currentTime >= previewDurationSec) {
        el.pause();
        setPlaying(false);
        setPreviewEnded(true);
      }
    };

    const onEnded = () => {
      setPlaying(false);
      setPreviewEnded(true);
    };

    el.addEventListener("timeupdate", onTimeUpdate);
    el.addEventListener("ended", onEnded);
    return () => {
      el.removeEventListener("timeupdate", onTimeUpdate);
      el.removeEventListener("ended", onEnded);
    };
  }, [previewDurationSec]);

  function startPreview() {
    onPreviewPlay?.();
    if (!previewUrl) {
      setPreviewEnded(true);
      return;
    }
    setPreviewEnded(false);
    setPlaying(true);
    const el = videoRef.current;
    if (el) {
      el.currentTime = 0;
      el.play().catch(() => {
        setMuted(true);
        el.muted = true;
        el.play().catch(() => {});
      });
    }
  }

  const remaining = Math.max(0, Math.ceil(previewDurationSec - elapsed));

  return (
    <div className="relative w-full aspect-video rounded-2xl sm:rounded-3xl overflow-hidden border border-white/12 bg-black shadow-[0_32px_90px_-24px_rgba(158,34,72,0.45)] group select-none">
      {/* Poster Thumbnail */}
      {!playing && (
        <Image
          src={thumbnailUrl}
          alt={title}
          fill
          unoptimized
          priority
          className="object-cover transition-transform duration-700 group-hover:scale-[1.02]"
        />
      )}

      {/* Preview Clip */}
      {previewUrl && (
        <video
          ref={videoRef}
          src={previewUrl}
          playsInline
          muted={muted}
          preload="metadata"
          controlsList="nodownload"
          onContextMenu={(e) => e.preventDefault()}
          className={`w-full h-full object-cover ${playing ? "block" : "hidden"}`}
        />
      )}

      {/* Atmospheric Dark Gradient Scrim */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/45" />

      {/* Top Metadata Strip */}
      <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex items-center justify-between gap-2 z-10">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-[var(--brand-secondary)]">
          <Lock className="size-3 text-[var(--brand-accent)]" />
          <span>{playing ? `PREVIEW · ${remaining}s LEFT` : "LOCKED FULL EDITION"}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[var(--brand-primary)]/90 px-2.5 py-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-white shadow">
            {qualityLabel(quality)}
          </span>
          <span className="rounded-full bg-black/70 backdrop-blur-md border border-white/15 px-2.5 py-1 font-mono text-[11px] text-white/90 tabular-nums">
            {formatDuration(durationSeconds)}
          </span>
        </div>
      </div>

      {/* Sound toggle while playing */}
      {playing && (
        <button
          type="button"
          onClick={() => {
            const next = !muted;
            setMuted(next);
            if (videoRef.current) videoRef.current.muted = next;
          }}
          aria-label={muted ? "Unmute preview" : "Mute preview"}
          className="absolute bottom-4 right-4 z-20 size-10 rounded-full bg-black/65 backdrop-blur-md border border-white/15 flex items-center justify-center text-white hover:bg-black/85"
        >
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </button>
      )}

      {/* Idle Play Preview Trigger */}
      {!playing && !previewEnded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 z-10 p-4">
          <motion.button
            type="button"
            onClick={startPreview}
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.95 }}
            aria-label="Play video preview"
            className="size-16 sm:size-20 rounded-full dv-cta-gradient flex items-center justify-center text-white shadow-[0_0_50px_rgba(158,34,72,0.75)] ring-4 ring-white/15"
          >
            <Play className="size-7 sm:size-8 fill-white ml-1" />
          </motion.button>
          <span className="rounded-full bg-black/70 backdrop-blur-md border border-white/15 px-3.5 py-1 text-xs font-medium text-white/95">
            {previewUrl ? `Watch ${previewDurationSec}s Free Preview` : "Preview Locked · Unlock Instant Access"}
          </span>
        </div>
      )}

      {/* Preview Ended Lock Screen */}
      <AnimatePresence>
        {previewEnded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center text-center p-6 gap-4"
          >
            <div className="size-12 rounded-2xl bg-[var(--brand-primary)]/25 border border-[var(--brand-primary)]/50 flex items-center justify-center text-[var(--brand-accent)]">
              <Sparkles className="size-6" />
            </div>
            <div className="space-y-1 max-w-md">
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white">
                Unlock Full {formatDuration(durationSeconds)} Release
              </h3>
              <p className="text-xs sm:text-sm text-white/75">
                Get immediate, uninterrupted {qualityLabel(quality)} playback with zero sign-up required.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                size="lg"
                onClick={onUnlockClick}
                className="h-11 px-6 rounded-xl dv-cta-gradient text-white font-semibold shadow-lg shadow-[var(--brand-primary)]/40"
              >
                {ctaText}
              </Button>
              {previewUrl && (
                <Button
                  size="lg"
                  variant="outline"
                  onClick={startPreview}
                  className="h-11 rounded-xl border-white/20 bg-white/5 text-white hover:bg-white/10"
                >
                  Replay Preview
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

