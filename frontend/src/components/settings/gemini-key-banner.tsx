"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function GeminiKeyBanner() {
  const pathname = usePathname();
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (pathname?.startsWith("/settings")) {
      setMissing(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/account/ai-key", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active) setMissing(data?.configured === false);
      } catch {
        // Ignore network errors in passive banner check
      }
    })();
    return () => {
      active = false;
    };
  }, [pathname]);

  if (!missing || pathname?.startsWith("/settings")) return null;

  return (
    <div
      role="status"
      className="border-b border-[#06d002]/30 bg-[#e6fbe6] px-4 py-2.5 text-sm text-[#002265]"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Add your Google Gemini API key</strong> to start generating AI clips (free local Whisper handles transcription).
        </span>
        <Link
          href="/settings#gemini-api-key-title"
          className="inline-flex shrink-0 items-center rounded-full bg-[#002265] px-3.5 py-1 text-xs font-semibold text-white transition-opacity hover:opacity-90"
        >
          Add Gemini Key →
        </Link>
      </div>
    </div>
  );
}
