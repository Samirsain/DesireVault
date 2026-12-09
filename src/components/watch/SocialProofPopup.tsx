"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Sparkles, X } from "lucide-react";

interface ProofItem {
  id: string;
  message: string;
  timeAgo: string;
  isDemo: boolean;
}

interface SocialProofPopupProps {
  slug: string;
  enabled: boolean;
  intervalSec: number;
}

export function SocialProofPopup({ slug, enabled, intervalSec }: SocialProofPopupProps) {
  const [items, setItems] = useState<ProofItem[]>([]);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    async function load() {
      try {
        const res = await fetch(`/api/videos/${encodeURIComponent(slug)}/social-proof`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { enabled?: boolean; items?: ProofItem[] };
        if (active && data.enabled && Array.isArray(data.items) && data.items.length > 0) {
          setItems(data.items);
          setVisible(true);
        }
      } catch {
        // Non-blocking
      }
    }

    const initialTimer = setTimeout(load, 3000);
    return () => {
      active = false;
      clearTimeout(initialTimer);
    };
  }, [slug, enabled]);

  useEffect(() => {
    if (!enabled || dismissed || items.length === 0) return;

    const cycleMs = Math.max(8, intervalSec) * 1000;
    const timer = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIndex((prev) => (prev + 1) % items.length);
        setVisible(true);
      }, 550);
    }, cycleMs);

    return () => clearInterval(timer);
  }, [enabled, dismissed, items.length, intervalSec]);

  if (!enabled || dismissed || items.length === 0) return null;

  const current = items[index % items.length];

  return (
    <div className="fixed z-30 left-3 right-3 top-20 sm:top-auto sm:right-auto sm:bottom-6 sm:left-6 sm:max-w-xs pointer-events-none">
      <AnimatePresence>
        {visible && current && (
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto rounded-2xl border border-black/10 bg-white/95 backdrop-blur-xl px-3.5 py-3 shadow-[0_18px_40px_-14px_rgba(26,20,23,0.22)] flex items-start gap-3"
          >
            <div className="size-9 rounded-xl bg-[#F9EDF1] border border-[#9E2248]/25 flex items-center justify-center text-[#9E2248] shrink-0 mt-0.5">
              {current.isDemo ? <Sparkles className="size-4" /> : <CheckCircle2 className="size-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-xs font-semibold text-[#1A1417] leading-snug block">
                {current.message}
              </span>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-[11px] text-[#615459]">{current.timeAgo}</span>
                {current.isDemo ? (
                  <span className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-800">
                    Demo Activity
                  </span>
                ) : (
                  <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                    Verified Order
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss notification"
              className="text-[#7A6C71] hover:text-[#1A1417] p-0.5"
            >
              <X className="size-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
