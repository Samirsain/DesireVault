"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatDuration, qualityLabel } from "@/lib/format";

interface SecureVideoPlayerProps {
  slug: string;
  videoId: string;
  title: string;
  quality: string;
  accessTokenParam?: string | null;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

export function SecureVideoPlayer({
  slug,
  videoId,
  title,
  quality,
  accessTokenParam,
}: SecureVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchSignedUrl = useCallback(
    async (preserveTime = false) => {
      try {
        const qs = accessTokenParam ? `?access=${encodeURIComponent(accessTokenParam)}` : "";
        const res = await fetch(`/api/videos/${encodeURIComponent(slug)}/stream-session${qs}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error("Unable to authorize secure video stream.");
        }
        const data = (await res.json()) as { streamUrl: string };
        const el = videoRef.current;
        const prevTime = preserveTime && el ? el.currentTime : 0;
        const wasPlaying = preserveTime && el ? !el.paused : false;

        setStreamUrl(data.streamUrl);
        setLoading(false);

        if (preserveTime && el) {
          requestAnimationFrame(() => {
            if (el) {
              el.currentTime = prevTime;
              if (wasPlaying) el.play().catch(() => {});
            }
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Stream authorization failed.");
        setLoading(false);
      }
    },
    [slug, accessTokenParam]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      if (active) {
        await fetchSignedUrl(false);
      }
    }
    void init();

    // Track unlocked stream view once
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId, eventType: "UNLOCK_STREAM" }),
    }).catch(() => {});

    // Refresh short-lived signed URL every 7 minutes before 10-minute expiry
    const refresh = setInterval(() => {
      void fetchSignedUrl(true);
    }, 7 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(refresh);
    };
  }, [fetchSignedUrl, videoId]);

  const scheduleHide = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setShowControls(false);
      }
    }, 2600);
  }, []);

  function togglePlay() {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
    scheduleHide();
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    const val = Number.parseFloat(e.target.value);
    if (videoRef.current && !Number.isNaN(val)) {
      videoRef.current.currentTime = val;
      setCurrentTime(val);
    }
  }

  function toggleMute() {
    const el = videoRef.current;
    if (!el) return;
    const next = !muted;
    el.muted = next;
    setMuted(next);
  }

  function handleVolume(e: React.ChangeEvent<HTMLInputElement>) {
    const val = Number.parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
    }
    setVolume(val);
    setMuted(val === 0);
  }

  function cycleSpeed() {
    const nextIdx = (SPEED_OPTIONS.indexOf(speed) + 1) % SPEED_OPTIONS.length;
    const nextSpeed = SPEED_OPTIONS[nextIdx];
    setSpeed(nextSpeed);
    if (videoRef.current) videoRef.current.playbackRate = nextSpeed;
  }

  async function toggleFullscreen() {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      await container.requestFullscreen?.().catch(() => {});
    } else {
      await document.exitFullscreen?.().catch(() => {});
    }
  }

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  if (loading) {
    return (
      <div className="w-full aspect-video rounded-2xl sm:rounded-3xl border border-white/15 bg-black/80 flex flex-col items-center justify-center gap-3">
        <div className="size-10 rounded-full border-2 border-[var(--brand-primary)] border-t-transparent animate-spin" />
        <p className="text-xs text-muted-foreground">Authorizing encrypted video stream...</p>
      </div>
    );
  }

  if (error || !streamUrl) {
    return (
      <div className="w-full aspect-video rounded-2xl sm:rounded-3xl border border-destructive/30 bg-black/80 flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-red-200">{error || "Unable to load protected stream."}</p>
        <button
          type="button"
          onClick={() => fetchSignedUrl(false)}
          className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-medium hover:bg-white/20"
        >
          <RotateCcw className="size-3.5" /> Retry Stream
        </button>
      </div>
    );
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHide}
      onTouchStart={scheduleHide}
      onContextMenu={(e) => e.preventDefault()}
      className="relative w-full aspect-video rounded-2xl sm:rounded-3xl overflow-hidden border border-emerald-500/30 bg-black shadow-[0_32px_90px_-24px_rgba(16,185,129,0.28)] select-none group"
    >
      <video
        ref={videoRef}
        src={streamUrl}
        playsInline
        preload="metadata"
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture
        onClick={togglePlay}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onError={() => fetchSignedUrl(true)}
        className="w-full h-full object-contain bg-black"
        aria-label={title}
      />

      {/* Top Unlocked Indicator */}
      <motion.div
        animate={{ opacity: showControls || !playing ? 1 : 0 }}
        transition={{ duration: 0.2 }}
        className="pointer-events-none absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex items-center justify-between gap-2"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 backdrop-blur-md border border-emerald-400/35 px-3 py-1 text-[11px] font-semibold text-emerald-200">
          <ShieldCheck className="size-3.5" />
          VIP UNLOCKED · SIGNED STREAM
        </span>
        <span className="rounded-full bg-black/65 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-white">
          {qualityLabel(quality)}
        </span>
      </motion.div>

      {/* Center Play Overlay when paused */}
      {!playing && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play unlocked video"
          className="absolute inset-0 m-auto size-16 sm:size-20 rounded-full dv-cta-gradient flex items-center justify-center text-white shadow-2xl ring-4 ring-white/15 transition-transform hover:scale-105"
        >
          <Play className="size-7 sm:size-8 fill-white ml-1" />
        </button>
      )}

      {/* Custom Cinema Controls Bar */}
      <motion.div
        animate={{ opacity: showControls || !playing ? 1 : 0 }}
        transition={{ duration: 0.2 }}
        className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-3 sm:px-5 pt-8 pb-3 sm:pb-4 space-y-2"
      >
        {/* Scrub Slider */}
        <div className="relative flex items-center group/scrub">
          <progress
            value={progressPct}
            max={100}
            className="w-full h-1.5 rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-white/20 [&::-webkit-progress-value]:bg-[var(--brand-primary)] [&::-moz-progress-bar]:bg-[var(--brand-primary)]"
          />
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            aria-label="Seek video timeline"
            className="absolute inset-0 w-full opacity-0 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "Pause" : "Play"}
              className="size-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
            >
              {playing ? <Pause className="size-4" /> : <Play className="size-4 fill-white" />}
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Unmute" : "Mute"}
                className="size-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/90"
              >
                {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={handleVolume}
                aria-label="Volume"
                className="hidden sm:block w-20 accent-[var(--brand-primary)] cursor-pointer"
              />
            </div>

            <span className="font-mono text-[11px] sm:text-xs text-white/85 tabular-nums">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={cycleSpeed}
              className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 font-mono text-xs text-white transition"
              title="Playback speed"
            >
              {speed}x
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="size-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
            >
              {isFullscreen ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
