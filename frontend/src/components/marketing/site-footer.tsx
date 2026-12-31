"use client";

import Image from "next/image";
import Link from "next/link";
import { COMPANY_NAME, SUPPORT_EMAIL } from "@/lib/site";

const linkClassName = "hover:text-foreground transition-colors";

const PRODUCT_LINKS = [
  { href: "/", label: "Home" },
  { href: "/ai-video-clipper", label: "AI Video Clipper" },
  { href: "/youtube-shorts-clipper", label: "YouTube Shorts Clipper" },
  { href: "/demo", label: "Demo" },
  { href: "/examples", label: "Examples" },
  { href: "/faq", label: "FAQ" },
  { href: "/status", label: "Status" },
  { href: "/sign-up", label: "Start Free" },
];

const LEGAL_LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/cookie-policy", label: "Cookie Policy" },
  { href: "/disclaimer", label: "Disclaimer" },
  { href: "/dmca", label: "DMCA Policy" },
];

/** Clean, minimal crawlable footer shared across all DigiClip public pages. */
export function SiteFooter() {
  return (
    <footer className="border-t px-6 py-12">
      <div className="mx-auto grid max-w-5xl gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.png" alt="DigiClip" width={24} height={24} className="rounded-md dark:invert" />
            <span className="font-display text-base font-bold tracking-tight">
              <span className="text-foreground">Digi</span>
              <span className="text-[#06d002]">Clip</span>
            </span>
          </Link>
          <p className="mt-3 max-w-xs text-xs leading-6 text-muted-foreground">
            100% free, 100% online AI video clipper by {COMPANY_NAME}. Turn long videos into captioned Shorts, Reels, and TikToks directly in your browser.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <a href={`mailto:${SUPPORT_EMAIL}`} className={linkClassName}>
              {SUPPORT_EMAIL}
            </a>
            <a href="/ads.txt" className={linkClassName}>ads.txt</a>
            <span>&copy; {new Date().getFullYear()} {COMPANY_NAME}</span>
          </div>
        </div>
        <nav aria-label="Product links">
          <p className="text-sm font-medium">Product</p>
          <ul className="mt-4 space-y-2.5 text-xs text-muted-foreground">
            {PRODUCT_LINKS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClassName}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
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
