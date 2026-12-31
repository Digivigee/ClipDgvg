import type { Locale } from "@/i18n/config";

/**
 * Single registry of active DigiClip public pages.
 */
export type MarketingLinkGroup = "product" | "guide" | "comparison";

export interface MarketingLink {
  languages?: readonly Locale[];
  href: string;
  group: MarketingLinkGroup;
  eyebrow: string;
  title: string;
  label: string;
  description: string;
  related: string[];
}

export const SELF_HOSTING_GUIDE_HREF = "/";
export const OPUSCLIP_COMPARISON_HREF = "/";

export const marketingLinks: MarketingLink[] = [
  {
    href: "/demo",
    group: "product",
    eyebrow: "Demo",
    title: "See real clips DigiClip made from a long video",
    label: "Demo",
    description: "Watch the output, then jump to each moment in the original source video.",
    related: ["/ai-video-clipper", "/youtube-shorts-clipper", "/examples"],
  },
  {
    href: "/ai-video-clipper",
    group: "guide",
    eyebrow: "AI Video Clipping",
    title: "Free online AI video clipper for Shorts, Reels, and TikTok",
    label: "AI video clipper",
    description: "How DigiClip finds moments, reframes faces, and adds captions directly in your browser.",
    related: ["/youtube-shorts-clipper", "/demo", "/examples"],
  },
  {
    href: "/youtube-shorts-clipper",
    group: "guide",
    eyebrow: "YouTube to Shorts",
    title: "Repurpose long YouTube videos into Shorts free online",
    label: "YouTube Shorts clipper",
    description: "A practical workflow for selecting, captioning, reframing, and reviewing clips online.",
    related: ["/demo", "/ai-video-clipper", "/examples"],
  },
];

export function getMarketingLink(href: string) {
  return marketingLinks.find((link) => link.href === href);
}

export function getMarketingLinks(group: MarketingLinkGroup) {
  return marketingLinks.filter((link) => link.group === group);
}

export function getRelatedMarketingLinks(href: string): MarketingLink[] {
  return (getMarketingLink(href)?.related ?? [])
    .map(getMarketingLink)
    .filter((link): link is MarketingLink => Boolean(link));
}
