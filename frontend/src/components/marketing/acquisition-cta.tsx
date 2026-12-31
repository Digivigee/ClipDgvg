import Link from "next/link";
import { getTranslations } from "next-intl/server";

export async function AcquisitionCta({ slug, locale }: { slug: string; locale: string }) {
  const t = await getTranslations({ locale, namespace: "seo.conversion" });
  return (
    <section aria-labelledby="start-your-workflow" className="mt-14 rounded-2xl border bg-muted/25 p-6 sm:p-8">
      <h2 id="start-your-workflow" className="text-2xl font-bold tracking-tight">{t(`${slug}.title`)}</h2>
      <p className="mt-3 max-w-3xl leading-7 text-muted-foreground">{t(`${slug}.body`)}</p>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="space-y-3">
          <h3 className="font-semibold">100% Free &amp; 100% Online</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            Run DigiClip directly in your browser with zero downloads, zero watermarks, and no paid plans. Add your own Google Gemini API key in Settings to generate clips anytime.
          </p>
          <Link href="/sign-up" className="inline-flex rounded-lg bg-foreground px-5 py-3 text-sm font-semibold text-background">{t(`${slug}.button`)}</Link>
        </div>
        <div className="space-y-3">
          <h3 className="font-semibold">See Real Output First</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            Browse sample vertical clips with AI-generated hooks, active-speaker framing, and synced captions before creating your account.
          </p>
          <Link href="/examples" className="inline-flex rounded-lg border px-5 py-3 text-sm font-semibold">Watch Examples</Link>
        </div>
      </div>
    </section>
  );
}
