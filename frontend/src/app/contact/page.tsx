import type { Metadata } from "next";
import { ContactForm } from "@/components/marketing/contact-form";
import { LegalPageShell, LegalSection } from "@/components/marketing/legal-shell";
import { pageAlternates } from "@/lib/seo";
import {
  COMPANY_LEGAL_EMAIL,
  COMPANY_NAME,
  COMPANY_REGISTERED_ADDRESS,
  DEFAULT_SITE_URL,
  DMCA_EMAIL,
  PRIVACY_EMAIL,
  SUPPORT_EMAIL,
  getSiteUrl,
} from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const url = `${getSiteUrl()}/contact`;
  return {
    title: { absolute: "Contact Us | DigiClip" },
    description:
      "Contact the DigiClip team at DIGIVIGEE for product support, Gemini API key setup help, privacy requests, DMCA notices, or partnerships.",
    alternates: pageAlternates("/contact"),
    openGraph: {
      title: "Contact Us | DigiClip",
      description: "Get in touch with DigiClip support and legal teams.",
      type: "website",
      url,
      siteName: "DigiClip",
    },
  };
}

export default function ContactPage() {
  return (
    <LegalPageShell
      title="Contact Us"
      subtitle={`We typically respond within 24–48 business hours. Reach ${COMPANY_NAME} / DigiClip below.`}
      activePath="/contact"
    >
      <LegalSection title="Send Us a Message">
        <ContactForm />
      </LegalSection>

      <LegalSection title="Direct Email Contacts">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-sm font-semibold text-foreground">General Support</p>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-1 block text-sm text-primary underline underline-offset-4">
              {SUPPORT_EMAIL}
            </a>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <p className="text-sm font-semibold text-foreground">Privacy &amp; Data Requests</p>
            <a href={`mailto:${PRIVACY_EMAIL}`} className="mt-1 block text-sm text-primary underline underline-offset-4">
              {PRIVACY_EMAIL}
            </a>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <p className="text-sm font-semibold text-foreground">Copyright / DMCA</p>
            <a href={`mailto:${DMCA_EMAIL}`} className="mt-1 block text-sm text-primary underline underline-offset-4">
              {DMCA_EMAIL}
            </a>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <p className="text-sm font-semibold text-foreground">Legal &amp; Partnerships</p>
            <a href={`mailto:${COMPANY_LEGAL_EMAIL}`} className="mt-1 block text-sm text-primary underline underline-offset-4">
              {COMPANY_LEGAL_EMAIL}
            </a>
          </div>
        </div>
      </LegalSection>

      <LegalSection title="Operator Details">
        <p>
          <strong className="text-foreground">Platform:</strong> DigiClip ({DEFAULT_SITE_URL})
          <br />
          <strong className="text-foreground">Operated by:</strong> {COMPANY_NAME}
          <br />
          <strong className="text-foreground">Location:</strong> {COMPANY_REGISTERED_ADDRESS}
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
