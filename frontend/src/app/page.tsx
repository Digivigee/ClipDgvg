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
  const title = "DigiClip – Free AI Video Clipper for Reels & Shorts";
  const description =
    "Turn long videos into viral 9:16 Reels, Shorts & clips with AI face tracking and auto-captions. 100% Free, No Watermark — by DIGIVIGEE.";
  const socialDescription =
    "100% Free, Online AI Video Clipper. Zero Watermarks. Auto Face Tracking & Captions.";
  const ogImage = {
    url: "https://clip.digivigee.com/og-image.png",
    width: 1200,
    height: 630,
    type: "image/png",
    alt: "DigiClip AI Video Clipper",
  };

  return {
    title: {
      absolute: title,
    },
    description,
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
      description: socialDescription,
      url: "https://clip.digivigee.com",
      siteName: "DigiClip by DIGIVIGEE",
      type: "website",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: socialDescription,
      images: [ogImage],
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
