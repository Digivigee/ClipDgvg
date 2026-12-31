"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import { catalogKey } from "@/i18n/config";
import { contentLangAttr } from "@/lib/localized-guides";
import { getMarketingLink, getMarketingLinks } from "@/lib/marketing-links";
import {
  COMPANY_NAME,
  COMPANY_REGISTERED_ADDRESS,
  SUPPORT_EMAIL,
} from "@/lib/site";

const linkClassName = "hover:text-foreground transition-colors";

const LEGAL_LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/cookie-policy", label: "Cookie Policy" },
  { href: "/disclaimer", label: "Disclaimer" },
  { href: "/dmca", label: "DMCA Policy" },
];

/** Crawlable footer shared by the landing page, policy pages, SEO pages, and blog. */
export function SiteFooter() {
  const locale = useLocale();
  const t = useTranslations("marketing");
  const columns = [
    {
      id: "guides",
      heading: t("footer.columns.guides"),
      hrefs: getMarketingLinks("guide").map((link) => link.href),
    },
    {
      id: "compare",
      heading: t("footer.columns.compare"),
      hrefs: [...getMarketingLinks("comparison").map((link) => link.href), "/blog"],
    },
    {
      id: "product",
      heading: t("footer.columns.product"),
      hrefs: [
        ...getMarketingLinks("product").map((link) => link.href),
        "/sign-up",
        "/#pricing",
        "/examples",
        "/faq",
        "/changelog",
        "/status",
      ],
    },
  ];

  return (
    <footer className="border-t px-6 py-12">
      <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-[1.25fr_1fr_1fr_1fr_0.9fr]">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.png" alt="ClipDgvg" width={24} height={24} className="rounded-md dark:invert" />
            <span className="text-sm font-semibold" style={{ fontFamily: "var(--font-syne), system-ui" }}>
              <span className="text-foreground">Clip</span><span className="text-[#06d002]">Dgvg</span>
            </span>
          </Link>
          <p className="mt-3 max-w-xs text-xs leading-6 text-muted-foreground">
            {t("footer.tagline")}
          </p>
          <p className="mt-2 max-w-xs text-xs leading-5 text-muted-foreground">
            Operated by <strong className="font-medium text-foreground">{COMPANY_NAME}</strong>
            {COMPANY_REGISTERED_ADDRESS ? ` · ${COMPANY_REGISTERED_ADDRESS}` : ""}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <a href={`mailto:${SUPPORT_EMAIL}`} className={linkClassName}>
              {SUPPORT_EMAIL}
            </a>
            <a href="/ads.txt" className={linkClassName}>ads.txt</a>
            <span>&copy; {new Date().getFullYear()} {COMPANY_NAME}</span>
          </div>
        </div>
        {columns.map((column) => (
          <nav key={column.id} aria-label={t("footer.columnLinks", { heading: column.heading })}>
            <p className="text-sm font-medium">{column.heading}</p>
            <ul className="mt-4 space-y-2.5 text-xs text-muted-foreground">
              {column.hrefs.map((href) => (
                <li key={href}>
                  <Link href={href} lang={contentLangAttr(getMarketingLink(href)?.languages, locale)} className={linkClassName}>{t(`links.${catalogKey(href)}.label`)}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <nav aria-label="Company and legal policies">
          <p className="text-sm font-medium">Company &amp; Legal</p>
          <ul className="mt-4 space-y-2.5 text-xs text-muted-foreground">
            {LEGAL_LINKS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClassName}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
