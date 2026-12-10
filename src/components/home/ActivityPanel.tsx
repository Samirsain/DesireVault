"use client";

import { useEffect, useState } from "react";
import type { ActivityFeed } from "@/lib/activity";

// ponytail: polling, not push; switch to Supabase Realtime if purchases must appear instantly.
const REFRESH_MS = 15_000;
const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function timeAgo(iso: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return "just now";
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour");
  return rtf.format(Math.round(seconds / 86400), "day");
}

/** A log of purchases the admin has verified; refreshes every 15 s while the tab is visible. */
export function ActivityPanel({ initial }: { initial: ActivityFeed }) {
  const [feed, setFeed] = useState(initial);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/activity", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((next: ActivityFeed | null) => next && setFeed(next))
        .catch(() => {});
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  if (!feed.enabled) return null;

  return (
    <aside aria-labelledby="activity-title">
      <h3 id="activity-title" className="flex flex-wrap items-center gap-x-3 gap-y-2 font-display text-xl font-black uppercase font-stretch-condensed">
        Live purchase activity
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/10 px-2.5 py-1 font-mono text-xs font-bold tracking-widest text-emerald-700 ring-1 ring-emerald-600/30">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
          </span>
          LIVE
        </span>
      </h3>

      {feed.items.length === 0 ? (
        <p className="mt-4 text-base leading-relaxed text-dark/75">
          Be among the first to join our premium video community.
        </p>
      ) : (
        <ol aria-live="polite" className="mt-4 border-b border-dark/20">
          {feed.items.map((item) => (
            <li
              key={item.id}
              className="border-t border-dark/20 py-3 animate-in fade-in slide-in-from-top-1 duration-500 motion-reduce:animate-none"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-base font-semibold">{feed.bundleName}</span>
                <time dateTime={item.at} suppressHydrationWarning className="shrink-0 font-mono text-xs text-dark/70">
                  {timeAgo(item.at)}
                </time>
              </span>
              <span className="block text-sm text-dark/70">
                {item.location ? `Purchased by a customer from ${item.location}` : "Purchase confirmed"}
              </span>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
