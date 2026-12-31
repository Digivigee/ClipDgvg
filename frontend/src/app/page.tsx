import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";

import { HomeRouter } from "@/components/home-router";
import { IntlScope } from "@/components/intl-scope";
import { assignLanding, LANDING_COOKIE } from "@/lib/landing-experiment";
import { getLandingFaqs } from "@/lib/landing-faq";
import { COMPANY_NAME, getSiteUrl } from "@/lib/site";
import { pageAlternates } from "@/lib/seo";

const siteUrl = getSiteUrl();

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketing");
  const title = t("metadata.title");

  return {
    title: {
      absolute: title,
    },
    description: t("metadata.description"),
    alternates: pageAlternates("/"),
    keywords: [
      t("metadata.keywords.clipper"),
      t("metadata.keywords.openSource"),
      t("metadata.keywords.shorts"),
      t("metadata.keywords.longToShorts"),
      t("metadata.keywords.maker"),
    ],
    openGraph: {
      title,
      description: t("metadata.openGraphDescription"),
      url: siteUrl,
      siteName: "DigiClip",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: t("metadata.twitterDescription"),
    },
  };
}

export default async function HomePage({ searchParams }: { searchParams: Promise<{ landing?: string | string[] }> }) {
  const landing = assignLanding({
    split: process.env.LANDING_EXPERIMENT,
    cookie: (await cookies()).get(LANDING_COOKIE)?.value,
    preview: (await searchParams).landing,
  });
  const t = await getTranslations("marketing");
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "DigiClip",
      legalName: COMPANY_NAME,
      url: siteUrl,
      logo: `${siteUrl}/logo.png`,
      address: {
        "@type": "PostalAddress",
        addressCountry: "IN",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "DigiClip",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web Browser",
      url: siteUrl,
      description: t("metadata.structured.software"),
      featureList: [
        t("metadata.structured.featureDiscovery"),
        t("metadata.structured.featureCrop"),
        t("metadata.structured.featureCaptions"),
        t("metadata.structured.featureExports"),
      ],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "DigiClip",
      url: siteUrl,
      description: t("metadata.structured.website"),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: getLandingFaqs(t).map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ];

  return (
    <>
      {structuredData.map((entry) => (
        <script
          key={entry["@type"]}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(entry) }}
        />
      ))}
      <IntlScope namespaces={["marketing", "editor", "agent"]}>
        <HomeRouter landing={landing} />
      </IntlScope>
    </>
  );
}
