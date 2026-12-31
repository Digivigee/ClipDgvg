"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ExternalIcon, LiveIcon, PlugIcon, PlusIcon, SparklesIcon } from "@/components/icons";

import { StudioMock } from "@/components/landing/editor-section";
import { WeekCalendar } from "@/components/landing/publish-section";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Button } from "@/components/ui/button";
import { isLandingOnlyModeEnabled } from "@/lib/app-flags";
import { getLandingFaqs } from "@/lib/landing-faq";
import { HOSTED_APP_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import { FinishedClips } from "./finished-clips";
import { HeroDemo } from "./hero-demo";
import { CTA, DOTS, Heading, MONO, MONO_ACCENT, SECTION } from "./kit";
import { LinkField } from "./link-field";
import { SourceTile } from "./source-tile";
import { Steps } from "./steps";

const NAV = [
  { href: "#how-it-works", key: "howItWorks" },
  { href: "#editor", key: "editor" },
  { href: "/examples", key: "examples" },
  { href: "#faq", key: "faq" },
] as const;

const MORE = [
  { key: "live", icon: LiveIcon },
  { key: "agent", icon: SparklesIcon },
  { key: "assistants", icon: PlugIcon },
] as const;

export default function CombinedLanding() {
  const t = useTranslations("marketing");
  const authEnabled = !isLandingOnlyModeEnabled;

  return (
    <div className={cn("min-h-screen bg-background text-foreground", MONO)} data-landing="combined">
      <Header authEnabled={authEnabled} />
      <main>
        <section className="relative px-5 pb-14 pt-24 sm:px-8 md:pt-28">
          <div aria-hidden className={cn(DOTS, "opacity-[0.05] mask-[linear-gradient(to_bottom,black,transparent_46rem)]")} />
          <div className="relative mx-auto flex max-w-4xl flex-col items-center text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#06d002]/30 bg-[#e6fbe6] px-3.5 py-1 text-xs font-semibold text-[#002265]">
              <span className="rounded-full bg-[#06d002] px-2 py-0.5 text-[10px] font-bold text-[#001847]">FREE</span>
              100% Free &amp; 100% Online — Runs right in your browser
            </div>
            <SourceBadges />
            <h1 className="mt-6 font-display text-[2.2rem] font-bold leading-[1.04] tracking-[-0.035em] text-balance sm:text-[3.5rem]">
              Long videos into{" "}
              <span className="block text-muted-foreground/75">ready-to-post clips.</span>
            </h1>
            <p className="mt-5 max-w-[36rem] text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
              Paste a YouTube, Twitch, or Kick link, or upload your own file. DigiClip finds the best moments, crops to 9:16, and adds word-by-word captions — 100% free online with no downloads and no watermarks.
            </p>
            <LinkField authEnabled={authEnabled} className="mt-7 w-full max-w-xl" />
            <p className="mt-3.5 text-sm text-muted-foreground">
              {authEnabled && <><Link href="/sign-up" className="font-medium text-foreground underline underline-offset-4">Upload a video</Link>{" · "}</>}
              100% Free · Browser-only · Zero watermarks · No paid plans
            </p>
          </div>
          <div className="relative mt-10"><HeroDemo /></div>
        </section>

        <Steps />
        <FinishedClips />

        <section id="editor" className={cn(SECTION, "scroll-mt-8 border-y bg-canvas")}>
          <Heading title={t("combined.editor.title")} body={t("combined.editor.body")} />
          <div className={cn("mx-auto mt-10 max-w-5xl", MONO_ACCENT)}><StudioMock /></div>
          <p className="mt-4 text-center text-sm text-muted-foreground">{t("combined.editor.tryIt")}</p>
        </section>

        <section className={SECTION}>
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[2fr_3fr] lg:gap-14">
            <div>
              <h2 className="font-display text-3xl font-bold leading-[1.08] tracking-tight text-balance sm:text-4xl">{t("combined.week.title")}</h2>
              <p className="mt-3 text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">{t("combined.week.body")}</p>
              {authEnabled && <Button asChild size="lg" className={cn("mt-6 h-12 rounded-full px-6", CTA)}><Link href="/sign-up">Start Clipping Free</Link></Button>}
            </div>
            <div className={cn("min-w-0", MONO_ACCENT)}><WeekCalendar /></div>
          </div>
          <dl className="mx-auto mt-16 grid max-w-5xl gap-x-8 gap-y-8 sm:grid-cols-3">
            {MORE.map(({ key, icon: Icon }) => (
              <div key={key}>
                <dt className="font-semibold tracking-tight"><Icon className="mb-3 size-5 text-muted-foreground" />{t(`combined.more.${key}.title`)}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-pretty text-muted-foreground">{t(`combined.more.${key}.body`)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="faq" className={cn(SECTION, "scroll-mt-8")}>
          <Heading title={t("combined.faq.title")} />
          <div className="mx-auto mt-8 max-w-3xl divide-y border-y">
            {getLandingFaqs(t).map((faq) => (
              <details key={faq.key} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4.5 text-left font-medium [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <PlusIcon large className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-45" />
                </summary>
                <p className="pb-5 pr-10 leading-relaxed text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-center"><Link href="/faq" className="text-sm font-medium underline underline-offset-4">{t("combined.faq.viewAll")}</Link></p>
        </section>

        <section className="px-3 pb-20 sm:px-8 md:pb-24">
          <div className="mx-auto flex max-w-6xl flex-col items-center rounded-[2rem] bg-[#002265] px-5 py-16 text-center text-white md:py-20">
            <h2 className="max-w-[22ch] font-display text-3xl font-bold leading-[1.08] tracking-tight text-balance sm:text-[2.75rem]">
              Turn your next long video into Shorts — 100% free online.
            </h2>
            <LinkField authEnabled={authEnabled} className="mt-7 w-full max-w-xl" />
            <p className="mt-4 text-sm text-white/75">Runs directly in your browser · No downloads · No paid plans · Zero watermarks</p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function SourceBadges() {
  return (
    <div className="flex">
      <SourceTile source="youtube" className="z-10 ring-1 ring-border" />
      {(["twitch", "kick", "upload"] as const).map((source, i) => (
        <SourceTile key={source} source={source} className={cn("ring-4 ring-background", ["ml-1 z-[3] rotate-3", "-ml-1 z-[2] -rotate-3", "-ml-1 z-[1] rotate-6"][i])} />
      ))}
    </div>
  );
}

function Header({ authEnabled }: { authEnabled: boolean }) {
  const t = useTranslations("marketing.nav");
  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-background/80 backdrop-blur-lg">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8 xl:px-0">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.png" alt="DigiClip" width={24} height={24} className="rounded-md dark:invert" />
          <span className="font-display text-[17px] font-bold tracking-tight">
            <span className="text-foreground">Digi</span><span className="text-[#06d002]">Clip</span>
          </span>
        </Link>
        <div className="hidden items-center gap-1 md:flex">
          {NAV.map(({ href, key }) =>
            href.startsWith("#") ? (
              <a key={key} href={href} className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">{t(key)}</a>
            ) : (
              <Link key={key} href={href} className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">{t(key)}</Link>
            )
          )}
        </div>
        <div className="flex items-center gap-1">
          {authEnabled ? (
            <>
              <Button asChild variant="ghost" size="sm" className="rounded-full max-[22.5rem]:hidden"><Link href="/sign-in">{t("signIn")}</Link></Button>
              <Button asChild size="sm" className={cn("rounded-full px-4", CTA)}><Link href="/sign-up">Start Free</Link></Button>
            </>
          ) : (
            <Button asChild size="sm" className={cn("rounded-full px-4", CTA)}>
              <a href={HOSTED_APP_URL} target="_blank" rel="noopener noreferrer">{t("openHosted")}<ExternalIcon className="size-3.5" /></a>
            </Button>
          )}
        </div>
      </nav>
    </header>
  );
}
