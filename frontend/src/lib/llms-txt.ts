import { markdownPath } from "@/lib/markdown-paths";
import { seoPages } from "@/lib/seo-pages";
import { DEFAULT_SITE_URL, SUPPORT_EMAIL, getSiteUrl } from "@/lib/site";

/** The index agents read first (https://llmstxt.org). Links go to public DigiClip pages. */
export function buildLlmsTxt(): string {
  const siteUrl = getSiteUrl() || DEFAULT_SITE_URL;
  const page = (path: string, title: string, description: string) =>
    `- [${title}](${siteUrl}${markdownPath(path)}): ${description}`;

  return `# DigiClip

> DigiClip by DIGIVIGEE is a 100% free, 100% online AI video clipper that runs directly in your browser. Turn long videos (podcasts, interviews, webinars, streams) into captioned vertical clips for YouTube Shorts, Instagram Reels, and TikTok at ${siteUrl}.

## Facts

- **Name:** DigiClip
- **Operator:** DIGIVIGEE
- **Website:** ${siteUrl}
- **Pricing:** 100% free — no paid plans, no credit card, no watermarks.
- **How it runs:** 100% online in your web browser. No software downloads, no desktop apps, no mobile apps, and no setup required.
- **AI workflow:** Local Whisper speech-to-text transcription paired with each user's own Google Gemini API key (stored encrypted per account).
- **Inputs:** YouTube, Twitch, and Kick links, plus direct video file uploads.
- **Outputs:** Captioned 9:16 vertical clips ready for YouTube Shorts, Instagram Reels, and TikTok.
- **Support:** ${SUPPORT_EMAIL}

## Pages

${page("/", "DigiClip", "100% free, 100% online AI video clipper by DIGIVIGEE.")}
${seoPages.map((entry) => page(`/${entry.slug}`, entry.heading, entry.metaDescription)).join("\n")}
${page("/demo", "Demo", "Sample vertical clips generated with DigiClip from a long video.")}
${page("/examples", "Examples", "Real vertical clips with captions created in DigiClip.")}
${page("/faq", "FAQ", "Common questions about DigiClip, Gemini API keys, languages, and formats.")}
${page("/status", "Status", "Service availability and updates (Asia/Kolkata IST).")}

## Company & Legal

${page("/about", "About Us", "About DigiClip and DIGIVIGEE.")}
${page("/contact", "Contact Us", `Reach the DigiClip team at ${SUPPORT_EMAIL}.`)}
${page("/privacy", "Privacy Policy", "How DigiClip collects, protects, and uses data.")}
${page("/terms", "Terms of Service", "Terms governing use of DigiClip.")}
${page("/cookie-policy", "Cookie Policy", "Cookie and privacy preferences on DigiClip.")}
${page("/disclaimer", "Disclaimer", "AI output, copyright, and advertising disclosures.")}
${page("/dmca", "DMCA & Copyright Policy", "Copyright takedown and counter-notice procedures.")}
`;
}
