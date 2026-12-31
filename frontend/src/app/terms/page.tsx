import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/marketing/legal-shell";
import { pageAlternates } from "@/lib/seo";
import { COMPANY_LEGAL_EMAIL, COMPANY_NAME, DEFAULT_SITE_URL, SUPPORT_EMAIL, getSiteUrl } from "@/lib/site";

const LAST_UPDATED = "December 31, 2026";

export async function generateMetadata(): Promise<Metadata> {
  const url = `${getSiteUrl()}/terms`;
  return {
    title: { absolute: "Terms of Service | ClipDgvg" },
    description:
      "Terms of Service governing access to and use of ClipDgvg, including user-supplied Google Gemini API keys, copyright responsibilities, and acceptable use.",
    alternates: pageAlternates("/terms"),
    openGraph: {
      title: "Terms of Service | ClipDgvg",
      description: "Terms of Service for ClipDgvg AI video clipping platform.",
      type: "website",
      url,
      siteName: "ClipDgvg",
    },
  };
}

export default function TermsOfServicePage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      subtitle={`Rules and guidelines for using ClipDgvg (${DEFAULT_SITE_URL}), operated by ${COMPANY_NAME}.`}
      lastUpdated={LAST_UPDATED}
      activePath="/terms"
    >
      <LegalSection title="1. Acceptance of Terms">
        <p>
          By accessing or using <strong>ClipDgvg</strong> (operated by <strong>{COMPANY_NAME}</strong> at{" "}
          <a href={DEFAULT_SITE_URL} className="text-foreground underline underline-offset-4">
            {DEFAULT_SITE_URL}
          </a>
          ), you agree to be bound by these Terms of Service and our{" "}
          <Link href="/privacy" className="text-foreground underline underline-offset-4">
            Privacy Policy
          </Link>
          . If you do not agree with any part of these terms, please do not use the service.
        </p>
      </LegalSection>

      <LegalSection title="2. User Accounts">
        <p>
          You are responsible for maintaining the confidentiality of your account credentials and for all activities
          conducted under your account. You must provide accurate information and notify us promptly at{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-foreground underline underline-offset-4">
            {SUPPORT_EMAIL}
          </a>{" "}
          if you suspect unauthorized access.
        </p>
      </LegalSection>

      <LegalSection title="3. Bring-Your-Own Google Gemini API Key (BYOK)">
        <p>
          ClipDgvg allows you to supply your own Google Gemini API key to power AI clip selection, titles, and editing
          suggestions. By saving a Gemini API key:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>You confirm you are authorized to use that API key and accept all Google API terms and usage charges.</li>
          <li>You remain solely responsible for quotas, rate limits, and billing on your Google AI Studio / Cloud account.</li>
          <li>You may remove or rotate your saved key at any time inside Account Settings.</li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Content Ownership & Copyright Responsibility">
        <p>
          You retain all ownership rights to original videos and clips you upload or create. However, you represent
          and warrant that you own or have obtained all necessary rights, licenses, or permissions to download,
          process, edit, and publish any source video you submit to ClipDgvg.
        </p>
        <p>
          Do not use ClipDgvg to infringe third-party copyrights, trademarks, or privacy rights. See our{" "}
          <Link href="/dmca" className="text-foreground underline underline-offset-4">
            DMCA &amp; Copyright Policy
          </Link>{" "}
          for takedown procedures.
        </p>
      </LegalSection>

      <LegalSection title="5. Acceptable Use">
        <p>You agree not to use ClipDgvg to:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Process or distribute unlawful, abusive, defamatory, harmful, or infringing content.</li>
          <li>Circumvent security controls, rate limits, or access another user&apos;s account or API keys.</li>
          <li>Interfere with platform infrastructure through automated abuse, scraping, or denial-of-service attacks.</li>
          <li>Violate the terms of service of third-party platforms (such as YouTube, Twitch, Kick, or Google).</li>
        </ul>
      </LegalSection>

      <LegalSection title="6. Advertising & Third-Party Links">
        <p>
          ClipDgvg may display advertisements served by third-party networks (including Google AdSense) and may link
          to external websites. We do not control or endorse third-party sites, products, or advertisements.
        </p>
      </LegalSection>

      <LegalSection title="7. Intellectual Property">
        <p>
          The ClipDgvg brand, website interface, custom design assets, and original editorial content are owned by{" "}
          {COMPANY_NAME} or its licensors and are protected by applicable intellectual property laws.
        </p>
      </LegalSection>

      <LegalSection title="8. Disclaimer of Warranties & Limitation of Liability">
        <p>
          ClipDgvg is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of
          any kind, express or implied. To the maximum extent permitted by law, {COMPANY_NAME} shall not be liable
          for any indirect, incidental, special, or consequential damages resulting from your use of the service or
          from AI-generated outputs. Please also read our{" "}
          <Link href="/disclaimer" className="text-foreground underline underline-offset-4">
            Disclaimer
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="9. Termination">
        <p>
          We reserve the right to suspend or terminate accounts that violate these Terms or our Acceptable Use rules,
          with or without notice when necessary to protect the platform or comply with legal obligations.
        </p>
      </LegalSection>

      <LegalSection title="10. Changes & Contact">
        <p>
          We may update these Terms from time to time. Continued use of ClipDgvg after changes are posted constitutes
          acceptance of the revised Terms. Questions may be sent to{" "}
          <a href={`mailto:${COMPANY_LEGAL_EMAIL}`} className="text-foreground underline underline-offset-4">
            {COMPANY_LEGAL_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
