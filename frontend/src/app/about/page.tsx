import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/marketing/legal-shell";
import { pageAlternates } from "@/lib/seo";
import { COMPANY_NAME, DEFAULT_SITE_URL, SUPPORT_EMAIL, getSiteUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const url = `${getSiteUrl()}/about`;
  return {
    title: { absolute: "About Us | DigiClip" },
    description:
      "Learn about DigiClip by DIGIVIGEE — a privacy-first AI video clipping platform helping creators turn long-form videos into captioned Shorts, Reels.",
    alternates: pageAlternates("/about"),
    openGraph: {
      title: "About Us | DigiClip",
      description: "About DigiClip — AI video clipping built for modern creators.",
      type: "website",
      url,
      siteName: "DigiClip by DIGIVIGEE",
      images: [
        {
          url: "https://clip.digivigee.com/og-image.png",
          width: 1200,
          height: 630,
          type: "image/png",
          alt: "DigiClip AI Video Clipper",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "About Us | DigiClip",
      description: "About DigiClip — AI video clipping built for modern creators.",
      images: ["https://clip.digivigee.com/og-image.png"],
    },
  };
}

export default function AboutPage() {
  return (
    <LegalPageShell
      title="About Us"
      subtitle={`Helping creators repurpose long-form video into ready-to-post vertical clips at ${DEFAULT_SITE_URL}.`}
      activePath="/about"
    >
      <LegalSection title="Who We Are">
        <p>
          <strong>DigiClip</strong> is a creator-focused AI video clipping platform built and operated by{" "}
          <strong>{COMPANY_NAME}</strong>. Our goal is simple: save podcasters, educators, streamers, and video
          teams hours of manual editing by turning long recordings into engaging 9:16 vertical Shorts, Reels with word-synced captions.
        </p>
      </LegalSection>

      <LegalSection title="How DigiClip Works">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong className="text-foreground">Bring Your Own Gemini AI Key:</strong> Unlike platforms that lock you
            into opaque AI credits, DigiClip lets every user connect their own Google Gemini API key directly in
            Settings — encrypted with AES-256-GCM and isolated per account.
          </li>
          <li>
            <strong className="text-foreground">Free Local Whisper Transcription:</strong> Speech-to-text runs locally
            on our server infrastructure using Whisper, so you do not need to pay for a second transcription API.
          </li>
          <li>
            <strong className="text-foreground">Creator-Ready Output:</strong> Automatic speaker-focused 9:16
            reframing, clean animated captions, hook titles, and zero forced watermarks.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Our Values & Content Standards">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong className="text-foreground">Transparency:</strong> We publish clear{" "}
            <Link href="/privacy" className="text-foreground underline underline-offset-4">
              Privacy
            </Link>
            ,{" "}
            <Link href="/cookie-policy" className="text-foreground underline underline-offset-4">
              Cookie
            </Link>
            , and{" "}
            <Link href="/terms" className="text-foreground underline underline-offset-4">
              Terms
            </Link>{" "}
            policies so users always know how their data and keys are handled.
          </li>
          <li>
            <strong className="text-foreground">Respect for Creators &amp; Copyright:</strong> DigiClip is built for
            creators working with content they own or have permission to repurpose. We enforce a strict{" "}
            <Link href="/dmca" className="text-foreground underline underline-offset-4">
              DMCA &amp; Copyright Policy
            </Link>
            .
          </li>
          <li>
            <strong className="text-foreground">Privacy by Design:</strong> API keys are encrypted at rest, never
            returned in plaintext, and never shared between accounts.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Get in Touch">
        <p>
          Have feedback, a partnership idea, or a support question? Reach out anytime at{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-foreground underline underline-offset-4">
            {SUPPORT_EMAIL}
          </a>{" "}
          or use our{" "}
          <Link href="/contact" className="text-foreground underline underline-offset-4">
            Contact Us
          </Link>{" "}
          page.
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
