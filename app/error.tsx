"use client";

import { useEffect } from "react";

/** Shown in place of the page if part of it fails while running. The menu above it keeps working. */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-[100svh] flex-col items-center justify-center bg-[var(--midnight-black)] px-5 py-28 text-center text-[var(--metallic-silver)]">
      <h1 className="text-balance text-[clamp(2.3rem,8vw,4.5rem)] font-medium leading-[1.02] tracking-[-.045em] text-[var(--pure-white)]">This page stopped working.</h1>
      <p className="mt-5 max-w-[42ch] text-pretty text-base leading-7 text-[#aab5c7]">Something went wrong while showing it. Trying again usually helps.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="button button-primary">Try again</button>
        <button type="button" onClick={() => window.location.reload()} className="button button-secondary">Reload the page</button>
      </div>
    </main>
  );
}
