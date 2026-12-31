export interface SeoPageLink {
  href: string;
  label: string;
}

export interface SeoPageSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  links?: SeoPageLink[];
}

export interface SeoPageFaq {
  question: string;
  answer: string;
}

export interface SeoPage {
  slug: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  heading: string;
  summary: string;
  keywords: string[];
  publishedAt: string;
  updatedAt: string;
  tableCaption: string;
  tableHeaders: [string, string, string];
  tableRows: Array<[string, string, string]>;
  sections: SeoPageSection[];
  faqs: SeoPageFaq[];
}

export const seoPages: SeoPage[] = [
  {
    slug: "ai-video-clipper",
    metaTitle: "Free Online AI Video Clipper for Shorts, Reels & TikTok | DigiClip",
    metaDescription:
      "Turn long videos into captioned 9:16 Shorts, Reels, and TikToks directly in your browser. DigiClip by DIGIVIGEE is 100% free and 100% online with zero watermarks.",
    eyebrow: "AI Video Clipping",
    heading: "Free online AI video clipper for turning long videos into viral-ready shorts",
    summary:
      "Paste a YouTube, Twitch, or Kick link, or upload a video file directly in your browser. DigiClip transcribes speech locally with Whisper, finds high-impact moments using your own Google Gemini API key, reframes speakers to 9:16, and adds animated word-synced captions — 100% free online with no downloads and no watermarks.",
    keywords: [
      "free AI video clipper",
      "online AI clip maker",
      "long video to shorts",
      "automatic video clipping",
      "AI shorts generator online",
    ],
    publishedAt: "2026-12-31",
    updatedAt: "2026-12-31",
    tableCaption: "DigiClip AI clipping capability matrix",
    tableHeaders: ["Workflow stage", "Manual editing", "DigiClip online"],
    tableRows: [
      ["Find moments", "Scrub through the entire video", "AI transcript analysis highlights top hooks"],
      ["Reframe", "Crop every shot by hand", "Automatic face-aware 9:16 vertical framing"],
      ["Caption", "Time subtitles line by line", "Word-synced animated captions directly in browser"],
      ["Export", "Configure each platform separately", "Clean, watermark-free clips ready for Shorts, Reels, and TikTok"],
    ],
    sections: [
      {
        heading: "Find promising moments without scrubbing the whole recording",
        paragraphs: [
          "DigiClip reduces the repetitive work between a long recording and a finished vertical clip: transcribing speech, spotting strong hooks, reframing shots to 9:16, and timing captions. Candidate scores help you review the most engaging passages first.",
          "Start with a podcast answer, interview insight, tutorial takeaway, or stream highlight. Review each suggested cut in the browser editor so every clip opens clearly and delivers a complete payoff.",
        ],
        bullets: [
          "Import YouTube, Twitch, and Kick links or upload your own video file",
          "Free local Whisper speech-to-text — no extra transcription key required",
          "Bring your own encrypted Google Gemini API key in Settings",
          "Zero software downloads, zero watermarks, zero paid plans",
        ],
      },
      {
        heading: "Finish the cut, captions, and framing directly in your browser",
        paragraphs: [
          "DigiClip runs 100% online. Open any generated clip inside the browser editor to trim edges, correct spellings, adjust caption colors and fonts, and preview at phone size before downloading your finished video.",
        ],
        links: [
          { href: "/youtube-shorts-clipper", label: "Turn long YouTube videos into Shorts" },
          { href: "/examples", label: "Watch sample DigiClip outputs" },
        ],
      },
    ],
    faqs: [
      {
        question: "Is DigiClip free to use?",
        answer:
          "Yes. DigiClip is 100% free and 100% online with no paid plans and zero watermarks. You simply add your own Google Gemini API key in Settings for AI clip selection, while audio transcription runs free using local Whisper.",
      },
      {
        question: "Do I need to download or install any software?",
        answer:
          "No. DigiClip runs completely in your web browser on desktop or mobile.",
      },
      {
        question: "Which video sources does DigiClip accept?",
        answer:
          "YouTube videos, Twitch VODs, Kick VODs, and direct video file uploads.",
      },
    ],
  },
  {
    slug: "youtube-shorts-clipper",
    metaTitle: "Free Online YouTube Shorts Clipper | DigiClip",
    metaDescription:
      "Turn long YouTube videos into captioned 9:16 Shorts right in your browser. DigiClip is 100% free online with local Whisper captions and zero watermarks.",
    eyebrow: "YouTube to Shorts",
    heading: "Turn long YouTube videos into captioned Shorts free online",
    summary:
      "Paste a YouTube link into DigiClip and generate vertical 9:16 clips with word-synced captions in minutes — directly inside your web browser with no software to install and zero watermarks.",
    keywords: [
      "YouTube Shorts clipper",
      "free YouTube to Shorts online",
      "AI Shorts maker",
      "long YouTube video to vertical clips",
    ],
    publishedAt: "2026-12-31",
    updatedAt: "2026-12-31",
    tableCaption: "YouTube Shorts clipping workflow in DigiClip",
    tableHeaders: ["Step", "What you do", "What DigiClip handles"],
    tableRows: [
      ["1. Add video", "Paste a YouTube URL", "Fetches source video and transcribes audio with Whisper"],
      ["2. Pick highlights", "Review ranked moments", "Gemini AI identifies hooks, insights, and payoffs"],
      ["3. Style & review", "Pick caption style in browser", "Vertical 9:16 reframing and word-level captions"],
      ["4. Export", "Save your Shorts", "Clean, watermark-free vertical video export"],
    ],
    sections: [
      {
        heading: "Repurpose interviews, podcasts, and tutorials in minutes",
        paragraphs: [
          "One 30-to-60-minute YouTube video often contains several self-contained stories or tips worth sharing as Shorts, Reels, or TikToks. DigiClip finds those moments automatically and prepares clean vertical cuts so you can focus on reviewing and publishing.",
        ],
        bullets: [
          "100% browser-based — nothing to install",
          "Word-by-word animated captions with custom fonts and colors",
          "Encrypted per-account Google Gemini API key (BYOK)",
          "No watermarks on exported clips",
        ],
        links: [
          { href: "/ai-video-clipper", label: "Explore the AI video clipper" },
          { href: "/demo", label: "See a live workflow demo" },
        ],
      },
      {
        heading: "Review before publishing",
        paragraphs: [
          "Always confirm you own or have permission to clip and share the source YouTube video. Check names, technical terms, and framing in the browser editor before uploading your finished Short.",
        ],
      },
    ],
    faqs: [
      {
        question: "Does DigiClip add a watermark to YouTube Shorts?",
        answer: "No. Every clip generated with DigiClip is completely watermark-free.",
      },
      {
        question: "Do I need a paid plan to clip YouTube videos?",
        answer:
          "No. DigiClip has no paid plans or credit-card requirements. Connect your own Google Gemini API key in Settings and start clipping online.",
      },
    ],
  },
];

export function getSeoPage(slug: string): SeoPage | undefined {
  return seoPages.find((page) => page.slug === slug);
}
