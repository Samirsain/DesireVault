"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * A compact 18+ dialog over a lightly dimmed page. The page behind stays visible but inert
 * (no clicks, no focus) until the visitor confirms.
 */
export function AgeGate({ brandName }: { brandName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.add("overflow-hidden");
    return () => document.documentElement.classList.remove("overflow-hidden");
  }, []);

  async function enter() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/age-verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: true }),
    }).catch(() => null);
    if (res?.ok) {
      router.refresh();
    } else {
      setError("Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-title"
      aria-describedby="age-desc"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 animate-in fade-in duration-300 motion-reduce:animate-none"
    >
      <article className="w-full max-w-xs rounded-2xl border border-paper/15 bg-dark-2/95 p-6 text-center shadow-2xl shadow-black/60 animate-in fade-in zoom-in-95 slide-in-from-bottom-4 duration-500 ease-out-expo motion-reduce:animate-none sm:max-w-sm sm:p-7">
        <span className="flex items-center justify-center gap-2">
          <Image src="/brand/logo-mark.png" alt="" width={26} height={24} priority />
          <span className="font-display text-sm font-bold text-paper">{brandName}</span>
        </span>
        <h1
          id="age-title"
          className="mt-4 font-display text-5xl leading-none font-black text-paper font-stretch-condensed"
        >
          18+
        </h1>
        <p id="age-desc" className="mt-2 text-sm leading-relaxed text-ash">
          Adults only. Confirm you are 18 or older to enter.
        </p>
        <button
          type="button"
          onClick={enter}
          disabled={busy}
          autoFocus
          className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-stamp px-5 font-display text-base font-black text-dark uppercase font-stretch-condensed shadow-lg shadow-stamp/30 transition duration-200 hover:bg-paper active:scale-95 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-paper disabled:opacity-60 motion-reduce:transition-none"
        >
          {busy ? "Entering…" : "I am 18+ – Enter"}
        </button>
        <a
          href="https://www.google.com"
          className="mt-2.5 flex min-h-11 w-full items-center justify-center rounded-xl border border-paper/25 px-5 text-sm font-semibold tracking-widest text-paper/85 uppercase transition-colors hover:bg-paper hover:text-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-paper"
        >
          Exit
        </a>
        {error && (
          <p role="alert" className="mt-3 text-sm text-paper">
            {error}
          </p>
        )}
        <p className="mt-4 text-xs leading-relaxed text-ash">
          By entering you confirm you are at least 18 and that viewing adult content is legal where you live.
        </p>
      </article>
    </section>
  );
}
