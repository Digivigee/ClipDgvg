import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/marketing/legal-shell";
import { pageAlternates } from "@/lib/seo";
import { COMPANY_LEGAL_EMAIL, COMPANY_NAME, DEFAULT_SITE_URL, getSiteUrl } from "@/lib/site";

const LAST_UPDATED = "December 31, 2026";

export async function generateMetadata(): Promise<Metadata> {
  const url = `${getSiteUrl()}/disclaimer`;
  return {
    title: { absolute: "Disclaimer | ClipDgvg" },
    description:
      "Disclaimer for ClipDgvg covering AI-generated outputs, copyright/fair-use responsibility, external platform links, and advertising disclosures.",
    alternates: pageAlternates("/disclaimer"),
    openGraph: {
      title: "Disclaimer | ClipDgvg",
      description: "Important disclaimers for ClipDgvg AI video clipping platform.",
      type: "website",
      url,
      siteName: "ClipDgvg",
    },
  };
}

export default function DisclaimerPage() {
  return (
    <LegalPageShell
      title="Disclaimer"
      subtitle={`Important notices regarding content, AI outputs, third-party links, and advertising on ClipDgvg (${DEFAULT_SITE_URL}).`}
      lastUpdated={LAST_UPDATED}
      activePath="/disclaimer"
    >
      <LegalSection title="1. General Information">
        <p>
          All content, guides, blog posts, and tools on <strong>ClipDgvg</strong> (operated by{" "}
          <strong>{COMPANY_NAME}</strong>) are provided in good faith for general informational and creator
          productivity purposes only. We make no warranties regarding completeness, accuracy, or reliability.
        </p>
      </LegalSection>

      <LegalSection title="2. AI-Generated Clips & Captions">
        <p>
          ClipDgvg uses speech-to-text transcription (local Whisper) and your configured Google Gemini AI model to
          suggest highlights, hook titles, edits, and captions. Automated AI outputs may occasionally contain
          inaccuracies, typos, or misinterpretations. Always review your clips and captions before publishing.
        </p>
      </LegalSection>

      <LegalSection title="3. Copyright & Third-Party Video Platforms">
        <p>
          ClipDgvg is an independent editing utility and is not affiliated with, endorsed by, or sponsored by YouTube,
          Google, Twitch, Kick, TikTok, or Instagram. Users are solely responsible for ensuring they have the legal
          right or permission to clip, edit, and share any source material. If you believe content infringes your
          rights, review our{" "}
          <Link href="/dmca" className="text-foreground underline underline-offset-4">
            DMCA &amp; Copyright Policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="4. Advertising & Affiliate Disclosure">
        <p>
          To support platform hosting and development, ClipDgvg may display third-party advertisements (such as{" "}
          <strong>Google AdSense</strong>) and may occasionally include affiliate links to creator tools. Clicking
          certain links or interacting with ads may generate revenue for {COMPANY_NAME} at no extra cost to you.
          Advertisements are clearly separated from editorial content.
        </p>
      </LegalSection>

      <LegalSection title="5. External Links & No Professional Advice">
        <p>
          Our website may contain links to external sites whose content and privacy practices we do not control.
          Nothing on ClipDgvg constitutes legal, copyright, financial, or professional advice.
        </p>
      </LegalSection>

      <LegalSection title="6. Contact">
        <p>
          For questions about this Disclaimer, contact{" "}
          <a href={`mailto:${COMPANY_LEGAL_EMAIL}`} className="text-foreground underline underline-offset-4">
            {COMPANY_LEGAL_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
