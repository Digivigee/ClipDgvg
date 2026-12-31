import Image from "next/image";
import Link from "next/link";
import { SiteFooter } from "@/components/marketing/site-footer";

const LEGAL_NAV = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/cookie-policy", label: "Cookies" },
  { href: "/disclaimer", label: "Disclaimer" },
  { href: "/dmca", label: "DMCA" },
];

export function LegalPageShell({
  title,
  subtitle,
  lastUpdated,
  activePath,
  children,
}: {
  title: string;
  subtitle?: string;
  lastUpdated?: string;
  activePath: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <Image src="/logo.png" alt="ClipDgvg" width={24} height={24} className="rounded-md dark:invert" />
            <span className="font-display text-[17px] font-bold tracking-tight">
              <span className="text-foreground">Clip</span>
              <span className="text-[#06d002]">Dgvg</span>
            </span>
          </Link>
          <nav aria-label="Legal and company pages" className="hidden items-center gap-1 md:flex">
            {LEGAL_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={
                  activePath === item.href
                    ? "rounded-full bg-[#e6fbe6] px-3 py-1.5 text-xs font-semibold text-[#002265]"
                    : "rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/"
            className="rounded-full border px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8 md:py-16">
        <div className="space-y-3 border-b pb-8">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {title}
          </h1>
          {subtitle && (
            <p className="text-base leading-7 text-muted-foreground">{subtitle}</p>
          )}
          {lastUpdated && (
            <p className="text-xs font-medium text-muted-foreground">
              Last updated: {lastUpdated}
            </p>
          )}
        </div>

        <div className="mt-10 space-y-9">{children}</div>

        <nav
          aria-label="Other policy pages"
          className="mt-14 flex flex-wrap gap-x-4 gap-y-2 border-t pt-8 text-xs text-muted-foreground"
        >
          {LEGAL_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={
                activePath === item.href
                  ? "font-semibold text-foreground underline underline-offset-4"
                  : "hover:text-foreground hover:underline underline-offset-4"
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </main>

      <SiteFooter />
    </div>
  );
}

export function LegalSection({
  title,
  id,
  children,
}: {
  title: string;
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-3">
      <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
        {title}
      </h2>
      <div className="space-y-3 text-sm leading-7 text-muted-foreground sm:text-base">
        {children}
      </div>
    </section>
  );
}
