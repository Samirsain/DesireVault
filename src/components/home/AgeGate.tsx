"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";

/** The darkroom door: nothing plays until the visitor confirms they are 18 or older. */
export function AgeGate({ brandName }: { brandName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <section className="flex min-h-screen items-center justify-center px-5 py-12">
      <article aria-labelledby="age-title" className="w-full max-w-md border-2 border-paper/80 bg-dark-2 p-8 text-center sm:p-10">
        <Image src="/brand/logo-mark.png" alt="" width={56} height={52} className="mx-auto" priority />
        <p className="mt-3 font-display text-lg font-bold text-paper">{brandName}</p>
        <p className="mt-8 font-display text-7xl leading-none font-black text-paper font-stretch-condensed">18+</p>
        <h1 id="age-title" className="mt-3 font-display text-3xl font-black text-paper uppercase font-stretch-condensed">
          Adults only
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ash">
          This website contains content for adults aged 18 and over. Please confirm your age to continue.
        </p>
        <button
          type="button"
          onClick={enter}
          disabled={busy}
          className="mt-8 flex min-h-12 w-full items-center justify-center bg-stamp px-6 font-display text-lg font-black text-dark uppercase font-stretch-condensed transition-colors hover:bg-paper focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-paper disabled:opacity-60"
        >
          {busy ? "Entering…" : "I am 18 or older, enter"}
        </button>
        <a
          href="https://www.google.com"
          className="mt-3 flex min-h-12 w-full items-center justify-center border border-paper/30 px-6 font-semibold text-paper/85 transition-colors hover:bg-paper hover:text-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-paper"
        >
          Leave
        </a>
        {error && (
          <p role="alert" className="mt-4 text-sm text-paper">
            {error}
          </p>
        )}
        <p className="mt-6 text-xs leading-relaxed text-ash">
          By entering you confirm you are at least 18 years old and that viewing adult content is legal where you live.
        </p>
      </article>
    </section>
  );
}
