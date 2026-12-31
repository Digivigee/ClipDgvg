"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CheckIcon, CopyIcon, LoadingIcon, RefreshIcon, SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export interface YouTubeMetadataPack {
  title: string;
  description: string;
  hashtags: string[];
  tags: string[];
  thumbnail_prompt: string;
}

interface ClipYouTubeMetadataButtonProps {
  clipId: string;
  initialMetadata?: YouTubeMetadataPack | null;
  onUpdated?: (clipId: string, metadata: YouTubeMetadataPack) => void;
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(`${label} copied`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  return (
    <Button type="button" variant="ghost" size="sm" onClick={handleCopy} className="h-7 gap-1 px-2 text-xs">
      {copied ? <CheckIcon className="size-3.5 text-[#06d002]" /> : <CopyIcon className="size-3.5" />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

export function ClipYouTubeMetadataButton({
  clipId,
  initialMetadata,
  onUpdated,
}: ClipYouTubeMetadataButtonProps) {
  const [open, setOpen] = useState(false);
  const [metadata, setMetadata] = useState<YouTubeMetadataPack | null>(initialMetadata ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = metadata ?? initialMetadata ?? null;

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/clips/${encodeURIComponent(clipId)}/metadata`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.detail || data?.error || "Could not generate YouTube metadata.");
      }
      if (data?.youtube_metadata) {
        setMetadata(data.youtube_metadata);
        onUpdated?.(clipId, data.youtube_metadata);
        toast.success("YouTube SEO pack ready");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate YouTube metadata.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = () => {
    setOpen(true);
    if (!current && !loading) {
      void generate();
    }
  };

  const fullPackText = current
    ? [
        `TITLE:\n${current.title}`,
        `DESCRIPTION:\n${current.description.trim()}\n\n${current.hashtags.join(" ")}`,
        `TAGS:\n${current.tags.join(", ")}`,
        `THUMBNAIL PROMPT:\n${current.thumbnail_prompt}`,
      ].join("\n\n---\n\n")
    : "";

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={handleOpen} className="gap-1.5">
        <SparklesIcon className="size-3.5" />
        YouTube SEO
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-lg">
          <SheetHeader className="border-b px-6 py-4 text-left">
            <SheetTitle className="flex items-center gap-2 text-base">
              <SparklesIcon className="size-4 text-[#06d002]" />
              AI YouTube Metadata Pack
            </SheetTitle>
            <SheetDescription className="text-xs">
              SEO-optimized Shorts title, description, hashtags, tags, and thumbnail prompt generated from this clip.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-5 px-6 py-5">
            {loading && !current && (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border bg-muted/30 py-12 text-sm text-muted-foreground">
                <LoadingIcon className="size-5 animate-spin" />
                Generating YouTube SEO metadata with Gemini...
              </div>
            )}

            {error && (
              <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive">
                {error}
              </div>
            )}

            {current && (
              <>
                <section className="space-y-1.5 rounded-xl border bg-card p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Title ({current.title.length}/70)
                    </span>
                    <CopyButton text={current.title} label="Title" />
                  </div>
                  <p className="text-sm font-semibold leading-snug text-foreground">{current.title}</p>
                </section>

                <section className="space-y-1.5 rounded-xl border bg-card p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Description
                    </span>
                    <CopyButton text={`${current.description.trim()}\n\n${current.hashtags.join(" ")}`} label="Description" />
                  </div>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {current.description.trim()}
                  </p>
                </section>

                <section className="space-y-2 rounded-xl border bg-card p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Hashtags
                    </span>
                    <CopyButton text={current.hashtags.join(" ")} label="Hashtags" />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {current.hashtags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#002265]/10 px-2.5 py-0.5 text-xs font-medium text-[#002265] dark:bg-[#06d002]/15 dark:text-[#7aff77]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </section>

                <section className="space-y-2 rounded-xl border bg-card p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      YouTube Studio Tags
                    </span>
                    <CopyButton text={current.tags.join(", ")} label="Tags" />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {current.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border bg-muted/50 px-2 py-0.5 text-xs text-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </section>

                <section className="space-y-1.5 rounded-xl border bg-card p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Thumbnail Prompt
                    </span>
                    <CopyButton text={current.thumbnail_prompt} label="Thumbnail prompt" />
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{current.thumbnail_prompt}</p>
                </section>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-background px-6 py-3.5">
            <Button type="button" variant="outline" size="sm" onClick={generate} disabled={loading} className="gap-1.5">
              {loading ? <LoadingIcon className="size-3.5 animate-spin" /> : <RefreshIcon className="size-3.5" />}
              {current ? "Regenerate" : "Generate"}
            </Button>
            {current && <CopyButton text={fullPackText} label="Full metadata pack" />}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
