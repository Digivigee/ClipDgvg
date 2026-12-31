import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/marketing/legal-shell";
import { pageAlternates } from "@/lib/seo";
import { DEFAULT_SITE_URL, PRIVACY_EMAIL, getSiteUrl } from "@/lib/site";

const LAST_UPDATED = "December 31, 2026";

export async function generateMetadata(): Promise<Metadata> {
  const url = `${getSiteUrl()}/cookie-policy`;
  return {
    title: { absolute: "Cookie Policy | DigiClip" },
    description:
      "Details on how DigiClip uses essential cookies, preference cookies, analytics, and Google AdSense advertising cookies, plus how to manage your cookie settings.",
    alternates: pageAlternates("/cookie-policy"),
    openGraph: {
      title: "Cookie Policy | DigiClip",
      description: "Cookie Policy for DigiClip explaining essential and advertising cookies.",
      type: "website",
      url,
      siteName: "DigiClip",
    },
  };
}

export default function CookiePolicyPage() {
  return (
    <LegalPageShell
      title="Cookie Policy"
      subtitle={`How cookies and similar technologies are used on DigiClip (${DEFAULT_SITE_URL}).`}
      lastUpdated={LAST_UPDATED}
      activePath="/cookie-policy"
    >
      <LegalSection title="1. What Are Cookies?">
        <p>
          Cookies are small text files placed on your device by websites you visit. They help sites remember your
          sign-in session, store preferences, understand how pages perform, and deliver relevant advertising.
        </p>
      </LegalSection>

      <LegalSection title="2. Types of Cookies We Use">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong className="text-foreground">Essential cookies:</strong> Strictly necessary for login sessions,
            CSRF protection, security, and core navigation. DigiClip cannot function properly without these.
          </li>
          <li>
            <strong className="text-foreground">Preference cookies:</strong> Remember your display settings such as
            light/dark theme, language selection, and cookie banner choice (stored in browser local storage).
          </li>
          <li>
            <strong className="text-foreground">Analytics cookies:</strong> Help us understand aggregate traffic
            patterns, page speed, and feature usage so we can improve the product.
          </li>
          <li>
            <strong className="text-foreground">Advertising cookies (Google AdSense):</strong> Used by Google and
            third-party advertising partners to display ads relevant to your interests, limit how often you see an
            ad, and measure ad effectiveness.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Google AdSense & DoubleClick Cookies">
        <p>
          Google, as a third-party vendor, uses cookies (including the DoubleClick / advertising cookie) to serve ads
          on DigiClip based on your prior visits to this website or other websites on the internet.
        </p>
        <p>
          You can opt out of personalized advertising by visiting{" "}
          <a
            href="https://adssettings.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline underline-offset-4"
          >
            Google Ads Settings
          </a>
          , or manage third-party cookie preferences at{" "}
          <a
            href="https://www.aboutads.info/choices/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline underline-offset-4"
          >
            www.aboutads.info/choices
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="4. How to Control or Disable Cookies">
        <p>
          You can choose <strong>Essential only</strong> or <strong>Accept all</strong> when our cookie banner
          appears. You can also delete or block cookies at any time through your browser settings (Chrome, Firefox,
          Safari, or Edge). Note that disabling essential cookies may prevent you from signing into DigiClip.
        </p>
      </LegalSection>

      <LegalSection title="5. More Information">
        <p>
          Read our{" "}
          <Link href="/privacy" className="text-foreground underline underline-offset-4">
            Privacy Policy
          </Link>{" "}
          for broader information on how we protect data, or email{" "}
          <a href={`mailto:${PRIVACY_EMAIL}`} className="text-foreground underline underline-offset-4">
            {PRIVACY_EMAIL}
          </a>{" "}
          with any questions.
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
