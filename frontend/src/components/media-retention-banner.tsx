"use client";

import { useEffect, useState } from "react";
import { ClockIcon, CloseIcon } from "@/components/icons";

const DISMISS_KEY = "digiclip_media_retention_notice_v1";

export function MediaRetentionBanner() {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, []);

  function dismiss() {
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    setDismissed(true);
  }

  if (dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative z-40 border-b border-amber-500/30 bg-amber-500/12 px-4 py-2 text-amber-950 dark:border-amber-400/25 dark:bg-amber-950/55 dark:text-amber-100"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2.5 pr-7 text-center text-xs leading-5 sm:text-[13px]">
        <ClockIcon className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300" />
        <p>
          <strong className="font-semibold">Storage Notice:</strong> All uploaded videos, generated clips, and media files are{" "}
          <strong className="font-semibold">automatically deleted after 24 hours</strong>. Please download and save your files to keep them.
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss storage notice"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-amber-800/80 transition hover:bg-amber-500/20 hover:text-amber-950 dark:text-amber-200/80 dark:hover:bg-amber-400/20 dark:hover:text-amber-50"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
