import { cn } from "@/lib/utils";

export const SECTION = "px-5 py-16 sm:px-8 md:py-24";

/** Every button that starts a clip. */
export const CTA = "bg-primary text-primary-foreground transition-colors hover:bg-[#00308c] shadow-sm";

/** Keep the DigiClip navy & green palette active across shared landing parts. */
export const MONO = "[--brand:#06d002] [--brand-foreground:#002265] [--brand-soft:#e6fbe6]";

/** For the editor and the calendar, where the accent stands apart from navy. */
export const MONO_ACCENT = "[--brand:#06d002]";

export const DOTS = "pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,currentColor_1px,transparent_0)] bg-size-[26px_26px]";

export function Heading({ title, body, className }: { title: string; body?: string; className?: string }) {
  return (
    <div className={cn("mx-auto max-w-2xl text-center", className)}>
      <h2 className="font-display text-3xl font-bold leading-[1.08] tracking-tight lining-nums text-balance sm:text-4xl [&:lang(zh)]:tracking-normal sm:[&:lang(zh)]:break-keep">{title}</h2>
      {body && <p className="mt-3 text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">{body}</p>}
    </div>
  );
}
