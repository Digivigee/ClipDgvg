"use client";

import { useEffect, useState } from "react";
import { LoadingIcon, RefreshIcon, SparklesIcon, UserIcon } from "@/components/icons";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface DetectedFace {
  id: string;
  label: string;
  thumbnail_url: string;
  appearances: number;
  confidence: number;
  sample_box?: { x: number; y: number; w: number; h: number };
}

export interface TrackingSelection {
  mode: "auto" | "locked" | "active_speaker";
  scan_id: string | null;
  selected_face_ids: string[];
}

interface FaceTrackerPickerProps {
  sourceUrl: string;
  value: TrackingSelection;
  onChange: (value: TrackingSelection) => void;
  disabled?: boolean;
}

export function FaceTrackerPicker({
  sourceUrl,
  value,
  onChange,
  disabled = false,
}: FaceTrackerPickerProps) {
  const [faces, setFaces] = useState<DetectedFace[]>([]);
  const [scanId, setScanId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scannedUrl, setScannedUrl] = useState<string>("");

  const runScan = async (urlToScan: string) => {
    if (!urlToScan.trim()) return;
    setLoading(true);
    setError(null);
    setScannedUrl(urlToScan.trim());
    try {
      const res = await fetch("/api/faces/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlToScan.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data?.faces) ? (data.faces as DetectedFace[]) : [];
      const nextScanId = typeof data?.scan_id === "string" ? data.scan_id : null;
      setFaces(list);
      setScanId(nextScanId);
      if (data?.message && list.length === 0) {
        setError(String(data.message));
      }
      onChange({
        mode: list.length >= 2 ? "active_speaker" : "auto",
        scan_id: nextScanId,
        selected_face_ids: [],
      });
    } catch {
      setFaces([]);
      setScanId(null);
      setError("Face scan unavailable — Auto Active Speaker tracking will be used.");
      onChange({ mode: "auto", scan_id: null, selected_face_ids: [] });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const trimmed = sourceUrl.trim();
    if (!trimmed || trimmed === scannedUrl) return;
    if (!/^https?:\/\//i.test(trimmed)) return;
    const timer = window.setTimeout(() => {
      void runScan(trimmed);
    }, 650);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceUrl]);

  const toggleFace = (id: string) => {
    const current = value.selected_face_ids;
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    const nextMode: TrackingSelection["mode"] =
      next.length === 1 ? "locked" : next.length >= 2 ? "active_speaker" : faces.length >= 2 ? "active_speaker" : "auto";
    onChange({
      mode: nextMode,
      scan_id: scanId,
      selected_face_ids: next,
    });
  };

  const selectAll = () => {
    onChange({
      mode: "active_speaker",
      scan_id: scanId,
      selected_face_ids: [],
    });
  };

  const isAllSelected = value.selected_face_ids.length === 0;
  const modeLabel =
    value.mode === "locked" && value.selected_face_ids.length === 1
      ? "Locked Character Tracking"
      : "Active Speaker Auto-Track";

  return (
    <section className="rounded-2xl border bg-card/70 p-4 space-y-3" aria-label="Select Faces to Track">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#06d002]/15 text-xs font-bold text-[#06d002]">
            2
          </span>
          <div>
            <h3 className="text-sm font-semibold">Select Faces to Track</h3>
            <p className="text-xs text-muted-foreground">
              Pick 1 person to lock the camera on them, or pick multiple / All for active speaker switching.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant="secondary"
            className={cn(
              "gap-1 text-[11px]",
              value.mode === "locked"
                ? "border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-400"
                : "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-[#06d002]",
            )}
          >
            {value.mode === "locked" ? <UserIcon className="size-3" /> : <SparklesIcon className="size-3" />}
            {modeLabel}
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled || loading || !sourceUrl.trim()}
            onClick={() => void runScan(sourceUrl)}
            className="h-7 gap-1 px-2 text-xs"
          >
            <RefreshIcon className={cn("size-3", loading && "animate-spin")} />
            {loading ? "Scanning..." : "Scan Faces"}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 rounded-xl bg-muted/60 px-3 py-4 text-xs text-muted-foreground">
          <LoadingIcon className="size-4 animate-spin text-[#06d002]" />
          <span>Detecting faces and building character thumbnails...</span>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={disabled}
            onClick={selectAll}
            className={cn(
              "flex min-w-[132px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center transition-all",
              isAllSelected
                ? "border-[#06d002] bg-[#06d002]/10 ring-1 ring-[#06d002]/50"
                : "border-border bg-background/60 hover:bg-muted",
            )}
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-[#06d002]">
              <SparklesIcon className="size-5" />
            </span>
            <span className="text-xs font-semibold">All / Auto Speaker</span>
            <span className="text-[10px] text-muted-foreground">Lip + Audio VAD</span>
          </button>

          {faces.map((face) => {
            const selected = value.selected_face_ids.includes(face.id);
            return (
              <button
                key={face.id}
                type="button"
                disabled={disabled}
                onClick={() => toggleFace(face.id)}
                className={cn(
                  "relative flex min-w-[104px] flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition-all",
                  selected
                    ? "border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/40"
                    : "border-border bg-background/60 hover:bg-muted",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full border text-[10px] font-bold",
                    selected ? "border-sky-500 bg-sky-500 text-white" : "border-muted-foreground/40 bg-background",
                  )}
                >
                  {selected ? "✓" : ""}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={face.thumbnail_url}
                  alt={face.label}
                  className="size-12 rounded-full border border-border object-cover"
                />
                <span className="text-xs font-semibold">{face.label}</span>
                <span className="text-[10px] text-muted-foreground">{face.appearances} shots</span>
              </button>
            );
          })}
        </div>
      )}

      {!loading && error && (
        <p className="text-[11px] text-muted-foreground">{error}</p>
      )}
    </section>
  );
}
