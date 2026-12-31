"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PageSection } from "@/components/app/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface GeminiKeyStatus {
  configured: boolean;
  provider: string;
  model: string;
  masked_key: string | null;
  updated_at: string | null;
  available_models: string[];
}

const DEFAULT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3-flash-preview",
  "gemini-3.5-flash",
  "gemini-3.8-flash",
  "gemini-3.1-pro-preview",
];

const MODEL_LABELS: Record<string, string> = {
  "gemini-3.5-flash-lite": "Gemini 3.5 Flash Lite (Recommended — fast & reliable)",
  "gemini-3-flash-preview": "Gemini 3 Flash Preview",
  "gemini-3.5-flash": "Gemini 3.5 Flash",
  "gemini-3.8-flash": "Gemini 3.8 Flash (Highest quality)",
  "gemini-3.1-pro-preview": "Gemini 3.1 Pro Preview",
};

export function GeminiKeySettings() {
  const [status, setStatus] = useState<GeminiKeyStatus | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [model, setModel] = useState("gemini-3.5-flash-lite");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/account/ai-key", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.detail || data?.error || "Could not load API key settings.");
        }
        if (active) {
          setStatus(data);
          setModel(data.model || "gemini-3.5-flash-lite");
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load API key settings.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function saveKey(verify: boolean) {
    setError(null);
    const trimmed = apiKeyInput.trim();
    if (!trimmed && !status?.configured) {
      setError("Please enter your Google Gemini API key.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/account/ai-key", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: trimmed || null,
          model,
          verify,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.detail || data?.error || "Failed to save Gemini API key.");
      }
      setStatus(data);
      setModel(data.model || model);
      setApiKeyInput("");
      toast.success(
        verify
          ? "Google Gemini API key verified and saved."
          : "Google Gemini settings saved."
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save Gemini API key.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function removeKey() {
    setError(null);
    setRemoving(true);
    try {
      const res = await fetch("/api/account/ai-key", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.detail || data?.error || "Failed to remove Gemini API key.");
      }
      setStatus(data);
      setApiKeyInput("");
      toast.success("Google Gemini API key removed.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to remove Gemini API key.";
      setError(message);
      toast.error(message);
    } finally {
      setRemoving(false);
    }
  }

  const models = status?.available_models?.length ? status.available_models : DEFAULT_MODELS;

  return (
    <PageSection
      titleId="gemini-api-key-title"
      title="Google Gemini API Key"
      description="Use your own Google Gemini API key to power AI clip selection, titles, and edits. Your key is encrypted and only used for your account."
      action={
        loading ? null : status?.configured ? (
          <Badge className="bg-[#e6fbe6] text-[#002265] border border-[#06d002]/40">
            Connected
          </Badge>
        ) : (
          <Badge variant="secondary">Required</Badge>
        )
      }
    >
      <div className="space-y-4">
        {status?.configured && status.masked_key && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#06d002]/30 bg-[#e6fbe6]/50 px-3.5 py-2.5 text-sm">
            <div>
              <span className="text-muted-foreground">Saved key: </span>
              <code className="font-mono font-medium text-foreground">{status.masked_key}</code>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={removeKey}
              disabled={removing || saving}
            >
              {removing ? "Removing..." : "Remove key"}
            </Button>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="gemini-api-key">
              {status?.configured ? "Replace API key (optional)" : "Gemini API key"}
            </Label>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-primary underline underline-offset-4 hover:opacity-80"
            >
              Get a free key in Google AI Studio →
            </a>
          </div>
          <Input
            id="gemini-api-key"
            type="password"
            autoComplete="off"
            placeholder="AIza..."
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            disabled={loading || saving}
          />
          <p className="text-xs text-muted-foreground">
            Transcription runs free locally using Whisper — Gemini is the only API key you need.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="gemini-model">Gemini model</Label>
          <Select value={model} onValueChange={setModel} disabled={loading || saving}>
            <SelectTrigger id="gemini-model" className="w-full sm:max-w-md">
              <SelectValue placeholder="Choose a Gemini model" />
            </SelectTrigger>
            <SelectContent>
              {models.map((item) => (
                <SelectItem key={item} value={item}>
                  {MODEL_LABELS[item] || item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            type="button"
            onClick={() => saveKey(true)}
            disabled={loading || saving || removing}
          >
            {saving ? "Saving..." : apiKeyInput.trim() ? "Verify & save key" : "Verify & update model"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => saveKey(false)}
            disabled={loading || saving || removing || (!apiKeyInput.trim() && !status?.configured)}
          >
            Save without verifying
          </Button>
        </div>
      </div>
    </PageSection>
  );
}
