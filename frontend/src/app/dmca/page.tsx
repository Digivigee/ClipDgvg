import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/marketing/legal-shell";
import { pageAlternates } from "@/lib/seo";
import { COMPANY_NAME, DEFAULT_SITE_URL, DMCA_EMAIL, getSiteUrl } from "@/lib/site";

const LAST_UPDATED = "December 31, 2026";

export async function generateMetadata(): Promise<Metadata> {
  const url = `${getSiteUrl()}/dmca`;
  return {
    title: { absolute: "DMCA & Copyright Policy | DigiClip" },
    description:
      "DMCA copyright takedown notice procedure, counter-notification steps, and repeat infringer policy for DigiClip.",
    alternates: pageAlternates("/dmca"),
    openGraph: {
      title: "DMCA & Copyright Policy | DigiClip",
      description: "Copyright and DMCA takedown policy for DigiClip.",
      type: "website",
      url,
      siteName: "DigiClip",
    },
  };
}

export default function DmcaPage() {
  return (
    <LegalPageShell
      title="DMCA & Copyright Policy"
      subtitle={`Copyright protection and takedown procedures for DigiClip (${DEFAULT_SITE_URL}), operated by ${COMPANY_NAME}.`}
      lastUpdated={LAST_UPDATED}
      activePath="/dmca"
    >
      <LegalSection title="1. Respect for Intellectual Property">
        <p>
          <strong>DigiClip</strong> respects the intellectual property rights of creators and copyright owners and
          expects all users to do the same. Users may only upload, submit, or clip videos that they own or have
          express authorization to process and distribute.
        </p>
      </LegalSection>

      <LegalSection title="2. Filing a Copyright Takedown Notice">
        <p>
          If you believe that material hosted on or processed through DigiClip infringes your copyright, please send
          a written notice to{" "}
          <a href={`mailto:${DMCA_EMAIL}`} className="text-foreground underline underline-offset-4">
            {DMCA_EMAIL}
          </a>{" "}
          containing the following details:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Your full name, email address, and physical or electronic signature.</li>
          <li>Identification of the copyrighted work claimed to have been infringed.</li>
          <li>The exact URL or identifier of the allegedly infringing material on DigiClip.</li>
          <li>
            A statement that you have a good-faith belief that the disputed use is not authorized by the copyright
            owner, its agent, or the law.
          </li>
          <li>
            A statement, under penalty of perjury, that the information in your notice is accurate and that you are
            the copyright owner or authorized to act on the owner&apos;s behalf.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Our Response">
        <p>
          Upon receiving a valid DMCA notice, we will review it promptly (typically within 24–72 hours), disable
          access to or remove the reported material where appropriate, and notify the responsible user.
        </p>
      </LegalSection>

      <LegalSection title="4. Counter-Notification">
        <p>
          If you believe your content was removed by mistake or misidentification, you may submit a counter-notice to{" "}
          <a href={`mailto:${DMCA_EMAIL}`} className="text-foreground underline underline-offset-4">
            {DMCA_EMAIL}
          </a>{" "}
          with your contact details, identification of the removed material, a statement of good-faith belief under
          penalty of perjury that removal was erroneous, and your signature.
        </p>
      </LegalSection>

      <LegalSection title="5. Repeat Infringer Policy">
        <p>
          In accordance with applicable copyright law, DigiClip may suspend or permanently terminate accounts of users
          who repeatedly infringe third-party copyrights. For additional legal details, review our{" "}
          <Link href="/terms" className="text-foreground underline underline-offset-4">
            Terms of Service
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
