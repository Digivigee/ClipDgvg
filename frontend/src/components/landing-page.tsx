"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import { ArrowRightIcon, CloseIcon, ExternalIcon, MenuIcon } from "@/components/icons";

import { DynamicEditsSection } from "@/components/landing/dynamic-edits-section";
import { EditorSection } from "@/components/landing/editor-section";
import { FaqSection } from "@/components/landing/faq-section";
import { FeatureBento } from "@/components/landing/feature-bento";
import { HeroStage } from "@/components/landing/hero-stage";
import { LiveClippingSection } from "@/components/landing/live-clipping-section";
import { Reveal } from "@/components/landing/reveal";
import { ProductFilm } from "@/components/landing/product-film";
import { PublishSection } from "@/components/landing/publish-section";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Button } from "@/components/ui/button";
import { isLandingOnlyModeEnabled } from "@/lib/app-flags";
import { HOSTED_APP_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#editor", label: "Editor" },
  { href: "#publish", label: "Publishing" },
  { href: "/examples", label: "Examples" },
  { href: "/faq", label: "FAQ" },
] as const;

function PrimaryCta({ authEnabled }: { authEnabled: boolean }) {
  if (authEnabled) {
    return (
      <Button asChild size="lg" className="h-12 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-[#00308c]">
        <Link href="/sign-up">
          Start Clipping Free
          <ArrowRightIcon className="size-4" />
        </Link>
      </Button>
    );
  }
  return (
    <Button asChild size="lg" className="h-12 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground">
      <a href={HOSTED_APP_URL} target="_blank" rel="noopener noreferrer">
        Open DigiClip
        <ExternalIcon className="size-4" />
      </a>
    </Button>
  );
}

export default function LandingPage() {
  const t = useTranslations("marketing");
  const authEnabled = !isLandingOnlyModeEnabled;
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ─── NAV ─── */}
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          scrolled ? "border-b bg-background/85 backdrop-blur-lg" : "bg-transparent",
        )}
      >
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.png" alt="DigiClip" width={24} height={24} className="rounded-md dark:invert" />
            <span className="font-display text-[17px] font-bold tracking-tight">
              <span className="text-foreground">Digi</span>
              <span className="text-[#06d002]">Clip</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map(({ href, label }) =>
              href.startsWith("#") ? (
                <a
                  key={href}
                  href={href}
                  className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {label}
                </a>
              ) : (
                <Link
                  key={href}
                  href={href}
                  className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {label}
                </Link>
              ),
            )}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            {authEnabled && (
              <Button asChild variant="ghost" size="sm" className="rounded-full">
                <Link href="/sign-in">Sign In</Link>
              </Button>
            )}
            <Button asChild size="sm" className="rounded-full bg-primary px-4 text-primary-foreground hover:bg-[#00308c]">
              <Link href="/sign-up">Try Free</Link>
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="inline-flex size-9 items-center justify-center rounded-full border md:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <CloseIcon className="size-4" /> : <MenuIcon className="size-4" />}
          </button>
        </nav>

        {mobileMenuOpen && (
          <div className="border-b bg-background px-6 py-4 md:hidden">
            <div className="flex flex-col gap-2">
              {NAV_LINKS.map(({ href, label }) =>
                href.startsWith("#") ? (
                  <a
                    key={href}
                    href={href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
                  >
                    {label}
                  </a>
                ) : (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
                  >
                    {label}
                  </Link>
                ),
              )}
              <div className="mt-2 flex gap-2 border-t pt-3">
                {authEnabled && (
                  <Button asChild variant="outline" size="sm" className="flex-1 rounded-full">
                    <Link href="/sign-in">Sign In</Link>
                  </Button>
                )}
                <Button asChild size="sm" className="flex-1 rounded-full bg-primary text-primary-foreground">
                  <Link href="/sign-up">Try Free</Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ─── HERO ─── */}
      <section className="relative overflow-hidden pb-20 pt-32 md:pb-28 md:pt-40">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.04] [background-image:radial-gradient(circle_at_1px_1px,currentColor_1px,transparent_0)] [background-size:28px_28px] [mask-image:linear-gradient(to_bottom,black,transparent_48rem)]"
        />
        <div className="relative mx-auto max-w-5xl px-6 text-center">
          <div
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#06d002]/35 bg-[#e6fbe6] px-3.5 py-1.5 text-xs font-medium text-[#002265]"
            style={{ animation: "landing-fade-in-up 0.6s ease-out both" }}
          >
            <span className="rounded-full bg-[#06d002] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#001847]">
              100% Free
            </span>
            100% Online AI Video Clipper — Runs directly in your browser
          </div>

          <h1
            className="mx-auto max-w-4xl font-display text-4xl font-extrabold leading-[1.03] tracking-[-0.035em] text-balance sm:text-6xl md:text-[4.5rem]"
            style={{ animation: "landing-fade-in-up 0.7s ease-out 0.08s both" }}
          >
            Long videos into{" "}
            <span className="text-muted-foreground/75">ready-to-post clips.</span>
          </h1>

          <p
            className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg"
            style={{ animation: "landing-fade-in-up 0.7s ease-out 0.16s both" }}
          >
            Paste a YouTube, Twitch, or Kick link, or upload your own file. DigiClip finds the best moments, crops around the speaker in 9:16, and adds word-by-word captions — completely free online with no downloads and no watermarks.
          </p>

          <div
            className="mt-9 flex flex-wrap items-center justify-center gap-3"
            style={{ animation: "landing-fade-in-up 0.7s ease-out 0.24s both" }}
          >
            <PrimaryCta authEnabled={authEnabled} />
            <Button asChild variant="outline" size="lg" className="h-12 rounded-full bg-background px-7 text-sm">
              <Link href="/examples">Watch Examples</Link>
            </Button>
          </div>
          <p
            className="mt-4 text-xs text-muted-foreground"
            style={{ animation: "landing-fade-in-up 0.7s ease-out 0.3s both" }}
          >
            100% Free &amp; Online · Browser-only · Zero watermarks · No paid plans
          </p>
        </div>

        <div className="mt-16 md:mt-20" style={{ animation: "landing-fade-in-up 0.9s ease-out 0.35s both" }}>
          <HeroStage />
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section id="how-it-works" className="scroll-mt-24 border-y bg-canvas py-24 md:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {t("film.title")}
            </h2>
            <p className="mt-3 text-base text-muted-foreground sm:text-lg">{t("film.body")}</p>
          </div>
          <ProductFilm />
        </div>
      </section>

      <FeatureBento />
      <EditorSection />
      <DynamicEditsSection />
      <LiveClippingSection />
      <PublishSection />
      <FaqSection />

      {/* ─── FINAL CTA ─── */}
      <section className="px-3 pb-24 md:pb-32">
        <Reveal>
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[36px] bg-[#002265] px-6 py-20 text-center text-white md:py-28">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_1px_1px,currentColor_1px,transparent_0)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
            />
            <div className="relative">
              <h2 className="mx-auto max-w-3xl font-display text-4xl font-bold leading-[1.02] tracking-[-0.03em] text-balance sm:text-6xl">
                Try DigiClip on your next video — 100% free online.
              </h2>
              <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/80">
                Works directly in your browser with no downloads, no paid plans, and zero watermarks. Bring your own Google Gemini API key for fast AI clip selection.
              </p>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <Button asChild size="lg" className="h-12 rounded-full bg-[#06d002] px-7 text-sm font-semibold text-[#001847] hover:bg-[#05b802]">
                  <Link href="/sign-up">
                    Start Clipping Free
                    <ArrowRightIcon className="size-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <SiteFooter />
    </div>
  );
}
