import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/marketing/legal-shell";
import { pageAlternates } from "@/lib/seo";
import { COMPANY_NAME, DEFAULT_SITE_URL, PRIVACY_EMAIL, getSiteUrl } from "@/lib/site";

const LAST_UPDATED = "December 31, 2026";

export async function generateMetadata(): Promise<Metadata> {
  const url = `${getSiteUrl()}/privacy`;
  return {
    title: { absolute: "Privacy Policy | ClipDgvg" },
    description:
      "Learn how ClipDgvg collects, uses, stores, and protects your information, including Google AdSense advertising cookies, DoubleClick disclosures, and encrypted Gemini API keys.",
    alternates: pageAlternates("/privacy"),
    openGraph: {
      title: "Privacy Policy | ClipDgvg",
      description:
        "Privacy Policy for ClipDgvg covering user data, encrypted BYOK Gemini API keys, cookies, and Google AdSense disclosures.",
      type: "website",
      url,
      siteName: "ClipDgvg",
    },
  };
}

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      subtitle={`How ClipDgvg (${DEFAULT_SITE_URL}), operated by ${COMPANY_NAME}, collects, uses, and protects your personal information.`}
      lastUpdated={LAST_UPDATED}
      activePath="/privacy"
    >
      <LegalSection title="1. Overview">
        <p>
          Welcome to <strong>ClipDgvg</strong> (operated by <strong>{COMPANY_NAME}</strong>, available at{" "}
          <a href={DEFAULT_SITE_URL} className="text-foreground underline underline-offset-4">
            {DEFAULT_SITE_URL}
          </a>
          ). Your privacy is important to us. This Privacy Policy explains what information we collect when you visit
          our website or use our AI video clipping tools, how we use it, and the choices you have.
        </p>
        <p>
          By accessing or using ClipDgvg, you agree to the practices described in this Privacy Policy. If you do not
          agree, please discontinue use of the site.
        </p>
      </LegalSection>

      <LegalSection title="2. Information We Collect">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong className="text-foreground">Account information:</strong> When you sign up, we collect your name,
            email address, and authentication credentials managed securely through encrypted sessions.
          </li>
          <li>
            <strong className="text-foreground">Bring-Your-Own Google Gemini API key (BYOK):</strong> If you add your
            own Google Gemini API key in Settings, we store it in our database using AES-256-GCM encryption. Plaintext
            keys are never returned to the browser, never logged, and never shared with other users.
          </li>
          <li>
            <strong className="text-foreground">Media &amp; transcripts:</strong> Video links, uploaded files,
            generated transcripts (processed locally via Whisper), and rendered short-form clips required to fulfill
            your clipping requests.
          </li>
          <li>
            <strong className="text-foreground">Log files &amp; usage data:</strong> Like most websites, our servers
            may log IP addresses, browser type, device information, referring/exit pages, timestamps, and error reports
            to keep the service secure and reliable.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. How We Use Your Information">
        <ul className="list-disc space-y-2 pl-6">
          <li>To provide, operate, maintain, and improve ClipDgvg.</li>
          <li>To process your videos, generate captions, and return clips using your configured Gemini API key.</li>
          <li>To authenticate your account, prevent abuse, and respond to support or legal requests.</li>
          <li>To analyze site performance and understand aggregate usage trends.</li>
          <li>To display relevant advertisements through third-party advertising partners such as Google AdSense.</li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Google AdSense & Third-Party Advertising Cookies" id="advertising">
        <p>
          We may use third-party advertising companies, including <strong>Google AdSense</strong>, to serve ads when
          you visit ClipDgvg. These companies may use information about your visits to this and other websites to
          provide advertisements about goods and services of interest to you.
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong className="text-foreground">Third-party vendors (including Google):</strong> Google uses cookies
            (including the DoubleClick / advertising cookie) to serve ads based on a user&apos;s prior visits to
            ClipDgvg or other websites on the internet.
          </li>
          <li>
            <strong className="text-foreground">Personalized ads opt-out:</strong> You may opt out of personalized
            advertising at any time by visiting{" "}
            <a
              href="https://adssettings.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline underline-offset-4"
            >
              Google Ads Settings
            </a>
            .
          </li>
          <li>
            <strong className="text-foreground">Additional opt-out choices:</strong> You can also opt out of some
            third-party vendors&apos; uses of cookies for personalized advertising by visiting{" "}
            <a
              href="https://www.aboutads.info/choices/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline underline-offset-4"
            >
              www.aboutads.info/choices
            </a>
            .
          </li>
          <li>
            <strong className="text-foreground">Google&apos;s privacy practices:</strong> Learn how Google uses data
            from sites that use its services at{" "}
            <a
              href="https://policies.google.com/technologies/partner-sites"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline underline-offset-4"
            >
              policies.google.com/technologies/partner-sites
            </a>
            .
          </li>
        </ul>
        <p>
          For full details on cookie types and controls, please read our{" "}
          <Link href="/cookie-policy" className="text-foreground underline underline-offset-4">
            Cookie Policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="5. Third-Party Services & AI Processing">
        <p>
          When you initiate a clip generation job using your own Google Gemini API key, transcript text and editing
          prompts are sent directly to Google&apos;s Gemini API under your API key and Google&apos;s applicable terms
          and{" "}
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline underline-offset-4"
          >
            Privacy Policy
          </a>
          . Audio transcription is performed locally using Whisper on our infrastructure.
        </p>
      </LegalSection>

      <LegalSection title="6. Data Retention & Security">
        <p>
          We retain your account data and encrypted API key only as long as your account remains active or until you
          delete your key or account. You can remove your saved Gemini API key at any time inside{" "}
          <Link href="/settings" className="text-foreground underline underline-offset-4">
            Settings
          </Link>
          . We use HTTPS encryption in transit and AES-256-GCM encryption for stored API keys, though no internet
          transmission can be guaranteed 100% secure.
        </p>
      </LegalSection>

      <LegalSection title="7. Your Privacy Rights (GDPR, CCPA & India DPDP Act)">
        <p>
          Depending on your jurisdiction — including the European Economic Area (GDPR), California (CCPA/CPRA), and
          India (Digital Personal Data Protection Act, 2023) — you have the right to:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Access, correct, or request deletion of your personal data.</li>
          <li>Withdraw consent for non-essential cookies or advertising personalization.</li>
          <li>Request export of your account information.</li>
          <li>Object to or restrict certain processing activities.</li>
        </ul>
        <p>
          To exercise any of these rights, email us at{" "}
          <a href={`mailto:${PRIVACY_EMAIL}`} className="text-foreground underline underline-offset-4">
            {PRIVACY_EMAIL}
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="8. Children's Information">
        <p>
          ClipDgvg is not directed to children under the age of 13 (or 16 in certain jurisdictions). We do not
          knowingly collect personally identifiable information from children. If you believe a child has provided
          personal information, please contact us so we can remove it promptly.
        </p>
      </LegalSection>

      <LegalSection title="9. Changes to This Policy">
        <p>
          We may update this Privacy Policy periodically to reflect service updates, advertising partners, or legal
          requirements. The updated date at the top of this page indicates when it was last revised.
        </p>
      </LegalSection>

      <LegalSection title="10. Contact Us">
        <p>
          If you have questions about this Privacy Policy, please contact us at{" "}
          <a href={`mailto:${PRIVACY_EMAIL}`} className="text-foreground underline underline-offset-4">
            {PRIVACY_EMAIL}
          </a>{" "}
          or visit our{" "}
          <Link href="/contact" className="text-foreground underline underline-offset-4">
            Contact Us
          </Link>{" "}
          page.
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
