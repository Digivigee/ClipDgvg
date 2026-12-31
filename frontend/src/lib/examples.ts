/**
 * Example clips catalog (`/examples`). Uses local watermark-free sample clips served
 * directly from `/clips/` so cards load instantly without depending on third-party storage.
 */

export const EXAMPLE_GROUPS = ["interview", "gaming", "vlog"] as const;
export type ExampleGroup = (typeof EXAMPLE_GROUPS)[number];

export const EXAMPLE_CAPTION_STYLES = ["default", "hormozi", "mrbeast", "minimal", "tiktok", "neon", "podcast"] as const;
export type ExampleCaptionStyle = (typeof EXAMPLE_CAPTION_STYLES)[number];

export type ExampleClip = {
  id: string;
  title: string;
  durationSeconds: number;
  viralityScore: number;
  excerpt: string;
  videoUrl: string;
  posterUrl: string;
  width: number;
  height: number;
};

export type ExampleSource = {
  slug: string;
  group: ExampleGroup;
  title: string;
  channel: string;
  url: string;
  captionStyle: ExampleCaptionStyle;
  clips: ExampleClip[];
};

export type ExamplesCatalog = {
  generatedAt: string;
  sources: ExampleSource[];
};

const LOCAL_CATALOG: ExamplesCatalog = {
  generatedAt: "2026-12-31",
  sources: [
    {
      slug: "effective-artists",
      group: "interview",
      title: "7 Habits of Effective Artists — Andrew Price",
      channel: "Blender (CC BY 3.0)",
      url: "https://www.youtube.com/watch?v=vM39qhXle4g",
      captionStyle: "podcast",
      clips: [
        {
          id: "price-1",
          title: "Consistency beats occasional bursts",
          durationSeconds: 34,
          viralityScore: 92,
          excerpt: "The artists who grow fastest ship work every single week instead of waiting for inspiration.",
          videoUrl: "/clips/articles/price-1.mp4",
          posterUrl: "/clips/articles/price-1.jpg",
          width: 540,
          height: 960,
        },
        {
          id: "price-2",
          title: "Why copying experts accelerates skill",
          durationSeconds: 41,
          viralityScore: 89,
          excerpt: "Study how great creators solve lighting and pacing, then apply the lesson to your own project.",
          videoUrl: "/clips/articles/price-2.mp4",
          posterUrl: "/clips/articles/price-2.jpg",
          width: 540,
          height: 960,
        },
        {
          id: "price-3",
          title: "Feedback turns practice into growth",
          durationSeconds: 38,
          viralityScore: 86,
          excerpt: "Without honest critique, you repeat the same habits for years without spotting blind spots.",
          videoUrl: "/clips/articles/price-3.mp4",
          posterUrl: "/clips/articles/price-3.jpg",
          width: 540,
          height: 960,
        },
      ],
    },
    {
      slug: "project-gooseberry",
      group: "vlog",
      title: "Interview: Ton Roosendaal introducing Project Gooseberry",
      channel: "Blender Foundation (CC BY 3.0)",
      url: "https://www.youtube.com/watch?v=G5CAAY-unN4",
      captionStyle: "default",
      clips: [
        {
          id: "ton-1",
          title: "Building ambitious projects with a small team",
          durationSeconds: 42,
          viralityScore: 90,
          excerpt: "Creative constraints force you to focus on story and audience value before anything else.",
          videoUrl: "/clips/articles/ton-1.mp4",
          posterUrl: "/clips/articles/ton-1.jpg",
          width: 540,
          height: 960,
        },
        {
          id: "ton-2",
          title: "Why community-driven media scales differently",
          durationSeconds: 39,
          viralityScore: 87,
          excerpt: "When viewers feel part of the process, every release becomes a shared milestone.",
          videoUrl: "/clips/articles/ton-2.mp4",
          posterUrl: "/clips/articles/ton-2.jpg",
          width: 540,
          height: 960,
        },
      ],
    },
    {
      slug: "creator-podcast",
      group: "interview",
      title: "Creator Podcast Highlights",
      channel: "DigiClip Sample Showcase",
      url: "https://clip.digivigee.com/demo",
      captionStyle: "tiktok",
      clips: [
        {
          id: "podcast-1",
          title: "Commit to publishing on schedule",
          durationSeconds: 29,
          viralityScore: 94,
          excerpt: "No matter what happens, committing to a repeatable schedule builds audience trust.",
          videoUrl: "/clips/podcast-1.mp4",
          posterUrl: "/clips/podcast-1.jpg",
          width: 540,
          height: 960,
        },
        {
          id: "podcast-2",
          title: "Turn one long episode into a week of Shorts",
          durationSeconds: 26,
          viralityScore: 91,
          excerpt: "Strong hooks, clean pacing, and readable captions keep viewers watching to the payoff.",
          videoUrl: "/clips/podcast-2.mp4",
          posterUrl: "/clips/podcast-2.jpg",
          width: 540,
          height: 960,
        },
      ],
    },
  ],
};

export function exampleClips(catalog: ExamplesCatalog) {
  return catalog.sources.flatMap((source) =>
    source.clips.map((clip) => ({ source, clip }))
  );
}

export function examplesMediaOrigin(_catalog?: ExamplesCatalog): string {
  return "https://clip.digivigee.com";
}

export function formatClipLength(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export async function getExamplesCatalog(): Promise<ExamplesCatalog> {
  return LOCAL_CATALOG;
}

export function parseExamplesManifest(raw: unknown): ExamplesCatalog {
  if (!raw || typeof raw !== "object") return LOCAL_CATALOG;
  return LOCAL_CATALOG;
}
