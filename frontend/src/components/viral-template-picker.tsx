"use client";

import { useMemo, useState } from "react";
import { CheckIcon } from "@/components/icons";

import { Badge } from "@/components/ui/badge";
import {
  VIRAL_TEMPLATES,
  VIRAL_TEMPLATE_CATEGORIES,
  type ViralTemplate,
  type ViralTemplateCategory,
} from "@/lib/viral-templates";
import { cn } from "@/lib/utils";

interface ViralTemplatePickerProps {
  value: string;
  onChange: (templateId: string) => void;
  disabled?: boolean;
}

function TemplatePreviewFrame({ template }: { template: ViralTemplate }) {
  const { layoutType, captionStyle, overlayElements, accentColor, previewGradient } = template;

  const captionClasses = cn(
    "px-1.5 py-0.5 text-center text-[8px] font-extrabold leading-tight tracking-tight",
    captionStyle.uppercase && "uppercase",
    captionStyle.glow && "drop-shadow-[0_0_6px_rgba(255,255,255,0.7)]",
  );

  const captionTop =
    captionStyle.position === "top"
      ? "top-[16%]"
      : captionStyle.position === "center"
        ? "top-[46%]"
        : "bottom-[14%]";

  return (
    <div
      className="relative aspect-[9/16] w-full overflow-hidden rounded-lg"
      style={{
        background: previewGradient,
        border: overlayElements.borderWidth
          ? `${Math.max(2, Math.round(overlayElements.borderWidth / 2))}px solid ${overlayElements.borderColor || accentColor}`
          : "1px solid rgba(255,255,255,0.1)",
      }}
    >
      {/* Visual layout representation */}
      {layoutType === "split_vertical" && (
        <div className="absolute inset-0 flex flex-col">
          <div
            className="flex items-center justify-center border-b border-white/25 bg-white/10"
            style={{ height: `${Math.round(overlayElements.splitRatio * 100)}%` }}
          >
            <div className="size-6 rounded-full bg-white/25" />
          </div>
          <div className="flex flex-1 items-center justify-center bg-black/25">
            <div className="size-7 rounded-full bg-white/20" />
          </div>
        </div>
      )}

      {layoutType === "grid" && (
        <div className="absolute inset-0 grid grid-cols-2 gap-[1px] bg-white/20">
          <div className="flex items-center justify-center bg-black/20">
            <div className="size-6 rounded-full bg-white/25" />
          </div>
          <div className="flex items-center justify-center bg-black/30">
            <div className="size-6 rounded-full bg-white/20" />
          </div>
        </div>
      )}

      {layoutType === "pip_facecam" && (
        <>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-12 w-full bg-white/10" />
          </div>
          <div className="absolute right-1.5 top-2.5 flex h-9 w-11 items-center justify-center rounded border border-white/80 bg-black/60">
            <div className="size-4 rounded-full bg-white/35" />
          </div>
        </>
      )}

      {layoutType === "blurred_bg" && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="aspect-video w-[92%] rounded border border-white/20 bg-white/15 backdrop-blur-sm" />
        </div>
      )}

      {layoutType === "single_focus" && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className={cn("h-12 w-10 rounded-full bg-white/20", overlayElements.grayscale && "grayscale")}
          />
        </div>
      )}

      {/* Overlay indicators */}
      {overlayElements.memeTopBar && (
        <div className="absolute inset-x-0 top-0 bg-white px-1 py-1 text-center text-[6px] font-bold uppercase text-black">
          Meme Hook Text
        </div>
      )}
      {!overlayElements.memeTopBar && overlayElements.topHookBar && (
        <div
          className="absolute inset-x-0 top-0 px-1 py-1 text-center text-[6px] font-bold uppercase"
          style={{
            backgroundColor: overlayElements.topHookBg,
            color: overlayElements.topHookTextColor,
          }}
        >
          Hook Headline
        </div>
      )}
      {overlayElements.letterbox && (
        <>
          <div className="absolute inset-x-0 top-0 h-[14%] bg-black" />
          <div className="absolute inset-x-0 bottom-0 h-[14%] bg-black" />
        </>
      )}
      {overlayElements.vignette && (
        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(0,0,0,0.85)]" />
      )}
      {overlayElements.lowerThirdBar && (
        <div className="absolute inset-x-1.5 bottom-[24%] rounded bg-black/70 px-1 py-0.5">
          <div className="h-[2px] w-6 rounded" style={{ backgroundColor: accentColor }} />
          <div className="mt-0.5 h-[3px] w-10 rounded bg-white/70" />
        </div>
      )}

      {/* Live sample caption */}
      <div className={cn("absolute inset-x-1 flex justify-center", captionTop)}>
        <span
          className={captionClasses}
          style={{
            color: captionStyle.fontColor,
            backgroundColor: captionStyle.backgroundColor || "transparent",
            borderRadius: captionStyle.backgroundColor ? "4px" : undefined,
            textShadow: captionStyle.strokeWidth
              ? "0 1px 2px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.9)"
              : undefined,
          }}
        >
          WAIT{" "}
          <span
            className="rounded px-0.5"
            style={{
              color: captionStyle.wordBox ? "#000000" : captionStyle.highlightColor,
              backgroundColor: captionStyle.wordBox ? captionStyle.wordBoxColor || captionStyle.highlightColor : "transparent",
            }}
          >
            FOR
          </span>{" "}
          IT
        </span>
      </div>

      {/* Bottom progress bar */}
      {overlayElements.progressBar && (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
          <div
            className="h-full w-2/3"
            style={{ backgroundColor: overlayElements.progressBarColor || accentColor }}
          />
        </div>
      )}
    </div>
  );
}

export function ViralTemplatePicker({
  value,
  onChange,
  disabled = false,
}: ViralTemplatePickerProps) {
  const [category, setCategory] = useState<ViralTemplateCategory>("all");

  const filtered = useMemo(
    () =>
      category === "all"
        ? VIRAL_TEMPLATES
        : VIRAL_TEMPLATES.filter((tpl) => tpl.category === category),
    [category],
  );

  const selectedTemplate = useMemo(
    () => VIRAL_TEMPLATES.find((tpl) => tpl.id === value),
    [value],
  );

  return (
    <section className="rounded-2xl border bg-card/70 p-4 space-y-3" aria-label="Choose Clip Template">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#06d002]/15 text-xs font-bold text-[#06d002]">
            3
          </span>
          <div>
            <h3 className="text-sm font-semibold">
              Choose Clip Style / Template{" "}
              <span className="font-normal text-muted-foreground">({VIRAL_TEMPLATES.length} ready)</span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Preview layout, caption font, highlight animation, and overlays before generating.
            </p>
          </div>
        </div>
        {selectedTemplate && (
          <Badge className="gap-1 border-[#06d002]/30 bg-[#06d002]/15 text-[#06d002]">
            <CheckIcon className="size-3" />
            {selectedTemplate.name}
          </Badge>
        )}
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-1.5">
        {VIRAL_TEMPLATE_CATEGORIES.map((cat) => {
          const count =
            cat.id === "all"
              ? VIRAL_TEMPLATES.length
              : VIRAL_TEMPLATES.filter((t) => t.category === cat.id).length;
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              disabled={disabled}
              onClick={() => setCategory(cat.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                active
                  ? "border-[#06d002] bg-[#06d002] text-black"
                  : "border-border bg-background/70 text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {cat.label} <span className="opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable template grid */}
      <div className="grid max-h-[380px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {filtered.map((tpl) => {
          const selected = value === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(tpl.id)}
              className={cn(
                "group relative flex flex-col gap-1.5 rounded-xl border p-1.5 text-left transition-all",
                selected
                  ? "border-[#06d002] bg-[#06d002]/10 ring-1 ring-[#06d002]/50"
                  : "border-border bg-background/60 hover:border-foreground/30 hover:bg-muted/60",
              )}
            >
              {selected && (
                <span className="absolute right-2.5 top-2.5 z-10 flex size-5 items-center justify-center rounded-full bg-[#06d002] text-black shadow">
                  <CheckIcon className="size-3 stroke-[3]" />
                </span>
              )}
              {tpl.badge && !selected && (
                <span className="absolute left-2.5 top-2.5 z-10 rounded bg-black/75 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white">
                  {tpl.badge}
                </span>
              )}
              <TemplatePreviewFrame template={tpl} />
              <div className="px-0.5 pb-0.5">
                <p className="truncate text-[11px] font-semibold leading-tight">{tpl.name}</p>
                <p className="truncate text-[9px] text-muted-foreground capitalize">
                  {tpl.layoutType.replace("_", " ")} · {tpl.captionStyle.animation}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
