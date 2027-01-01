import type { Metadata } from "next";

import { markdownPath } from "@/lib/markdown-paths";
import { getSiteUrl } from "@/lib/site";

export const DEFAULT_OG_IMAGE = {
  url: "https://clip.digivigee.com/og-image.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "DigiClip AI Video Clipper",
} as const;

/** Canonical URL of a public page, plus the Markdown copy agents can read instead. */
export function pageAlternates(path: string): Metadata["alternates"] {
  const siteUrl = getSiteUrl();
  return {
    canonical: path === "/" ? siteUrl : `${siteUrl}${path}`,
    types: { "text/markdown": `${siteUrl}${markdownPath(path)}` },
  };
}

export const noIndexMetadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export const noIndexFollowMetadata: Metadata = {
  robots: {
    index: false,
    follow: true,
    nocache: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
};
