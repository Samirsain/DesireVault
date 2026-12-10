"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { HomeVideo } from "@/lib/home-videos";
import { formatDuration } from "@/lib/video-source";
import { VideoPlayer } from "@/components/home/VideoPlayer";

const fr = (n: number) => String(n).padStart(2, "0");

/** White grease-pencil loop, drawn around a frame on hover or keyboard focus. */
function PencilCircle() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute -inset-2.5 sm:-inset-3">
      <svg viewBox="0 0 180 108" preserveAspectRatio="none" className="h-full w-full overflow-visible">
        <path
          d="M17 59 C10 22, 121 4, 164 33 C183 54, 161 95, 90 100 C33 105, 5 82, 14 55 C19 37, 54 18, 104 14"
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          className="pencil-path text-paper group-hover:pencil-on group-focus-visible:pencil-on"
        />
      </svg>
    </span>
  );
}

/**
 * The contact sheet: the chosen frame is printed big (the player), the other numbered
 * frames sit on one film strip. Choosing a frame swaps it into the print.
 */
export function Showcase({ videos }: { videos: HomeVideo[] }) {
  const [order, setOrder] = useState(videos);
  const printRef = useRef<HTMLElement>(null);
  const [current, ...frames] = order;

  if (!current) {
    return (
      <section className="mx-auto w-full max-w-5xl">
        <span className="block bg-paper p-2 sm:p-3">
          <span className="flex aspect-video flex-col items-center justify-center gap-2 bg-dark-2 px-6 text-center">
            <span className="font-display text-xl font-bold text-paper font-stretch-condensed uppercase sm:text-3xl">
              The next roll is being developed
            </span>
            <span className="text-sm text-ash">New previews will appear here soon.</span>
          </span>
        </span>
      </section>
    );
  }

  function choose(index: number) {
    setOrder((prev) => {
      const next = [...prev];
      [next[0], next[index + 1]] = [next[index + 1], next[0]];
      return next;
    });
    if ((printRef.current?.getBoundingClientRect().top ?? 0) < 0) {
      printRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <section aria-label="Video previews" className="mx-auto w-full max-w-5xl">
      <figure ref={printRef} className="scroll-mt-20">
        <span className="block bg-paper p-1.5 sm:p-3">
          <span className="relative block aspect-video overflow-hidden bg-film">
            <span key={current.id} className="absolute inset-0">
              <VideoPlayer video={current} />
            </span>
            {/* The print develops: blank paper fades to the image. */}
            <span
              key={`develop-${current.id}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 animate-develop bg-paper motion-reduce:hidden"
            />
          </span>
        </span>
        <figcaption className="mt-3 flex items-baseline gap-3 sm:mt-4 sm:gap-4">
          <span className="shrink-0 font-mono text-sm font-semibold text-edge">FR {fr(current.frame)}</span>
          <span className="min-w-0 font-display text-xl leading-tight font-bold text-paper sm:text-2xl">
            {current.title}
          </span>
          {current.durationSeconds != null && (
            <span className="ml-auto shrink-0 font-mono text-sm text-ash tabular-nums">
              {formatDuration(current.durationSeconds)}
            </span>
          )}
        </figcaption>
      </figure>

      {frames.length > 0 && (
        <section aria-label="More previews" className="film-strip mt-6 px-3 pt-8 pb-9 sm:mt-8 sm:px-5">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-7 lg:grid-cols-4 lg:gap-x-6">
            {frames.map((video, i) => (
              <li key={video.id}>
                <button
                  type="button"
                  onClick={() => choose(i)}
                  aria-label={`Play frame ${fr(video.frame)}: ${video.title}`}
                  className="group block w-full text-left focus-visible:outline-none"
                >
                  <span className="relative block">
                    <span className="relative block aspect-video overflow-hidden bg-dark-2">
                      {video.posterUrl ? (
                        <Image
                          src={video.posterUrl}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 240px, 45vw"
                          className="object-cover brightness-75 transition duration-300 group-hover:brightness-100 group-focus-visible:brightness-100 motion-reduce:transition-none"
                        />
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center font-mono text-sm text-ash">
                          FR {fr(video.frame)}
                        </span>
                      )}
                    </span>
                    <PencilCircle />
                  </span>
                  <span className="mt-2.5 flex items-center justify-between font-mono text-xs font-semibold text-edge">
                    <span>{fr(video.frame)}</span>
                    {video.durationSeconds != null && (
                      <span className="tabular-nums">{formatDuration(video.durationSeconds)}</span>
                    )}
                  </span>
                  <span className="mt-1 line-clamp-2 block text-sm leading-snug font-semibold text-paper/85 group-hover:text-paper sm:text-base">
                    {video.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
