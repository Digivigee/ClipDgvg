"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertIcon, CheckIcon, LoadingIcon, RefreshIcon, SearchIcon } from "@/components/icons";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SocialProviderIcon } from "@/components/social-provider-icon";
import { cn } from "@/lib/utils";

export interface SelectableMetaAccount {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  category: string | null;
  linked_ig_username: string | null;
  page_name: string | null;
}

interface SocialAccountPickerModalProps {
  provider: "facebook" | "instagram" | null;
  selectionId: string | null;
  onClose: () => void;
  onConnected: (provider: "facebook" | "instagram", count: number, firstName: string) => void;
}

export function SocialAccountPickerModal({
  provider,
  selectionId,
  onClose,
  onConnected,
}: SocialAccountPickerModalProps) {
  const open = Boolean(provider && selectionId);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<SelectableMetaAccount[]>([]);
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open || !selectionId) return;
    let active = true;
    setLoading(true);
    setError(null);
    setQuery("");
    setSelectedIds(new Set());
    fetch(`/api/social/selections/${encodeURIComponent(selectionId)}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.detail || "Could not load available accounts.");
        }
        return data;
      })
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data?.accounts) ? (data.accounts as SelectableMetaAccount[]) : [];
        setAccounts(list);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load available accounts.");
        setAccounts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, selectionId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter((item) => {
      const hay = [
        item.display_name,
        item.username,
        item.linked_ig_username,
        item.page_name,
        item.category,
        item.id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [accounts, query]);

  const toggle = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const item of filtered) next.add(item.id);
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const handleConfirm = async () => {
    if (!provider || !selectionId || selectedIds.size === 0 || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/social/selections/${encodeURIComponent(selectionId)}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selected_ids: Array.from(selectedIds) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.detail || "Could not connect selected account(s).");
      }
      const list = Array.isArray(data?.connections) ? data.connections : [];
      const first = data?.connection || list[0];
      const firstName = String(first?.username || first?.display_name || "");
      onConnected(provider, list.length || selectedIds.size, firstName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect selected account(s).");
    } finally {
      setSubmitting(false);
    }
  };

  const isFacebook = provider === "facebook";
  const title = isFacebook ? "Select Facebook Page(s)" : "Select Instagram Account(s)";
  const description = isFacebook
    ? "Choose the exact managed Facebook Page(s) you want to connect to DigiClip. Nothing is auto-selected."
    : "Choose the Instagram Business or Creator account(s) you want to connect to DigiClip. Nothing is auto-selected.";

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && !submitting) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {provider && <SocialProviderIcon provider={provider} className="size-5" />}
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <LoadingIcon className="size-4 animate-spin" />
            <span>Loading all available accounts from Meta...</span>
          </div>
        ) : accounts.length === 0 ? (
          <div className="space-y-3 rounded-xl border bg-muted/40 p-4 text-sm">
            <div className="flex items-start gap-2 text-destructive">
              <AlertIcon className="mt-0.5 size-4 shrink-0" />
              <p>
                {error ||
                  (isFacebook
                    ? "No managed Facebook Pages were found. Make sure you selected your Page(s) in the Meta login popup."
                    : "No Instagram Business or Creator account was found. Please link your Instagram Professional account to a Facebook Page, then click Reconnect and allow access.")}
              </p>
            </div>
            {provider && (
              <Button asChild size="sm" variant="outline" className="gap-1.5">
                <a href={`/api/social/connect/${provider}`}>
                  <RefreshIcon className="size-3.5" />
                  Reconnect
                </a>
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isFacebook ? "Search Pages by name or @username..." : "Search Instagram accounts..."}
                className="pl-9"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Showing {filtered.length} of {accounts.length} {isFacebook ? "Pages" : "accounts"}
                {selectedIds.size > 0 ? ` · ${selectedIds.size} selected` : ""}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={selectVisible}
                  className="font-medium text-foreground underline-offset-2 hover:underline"
                >
                  Select visible
                </button>
                {selectedIds.size > 0 && (
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="underline-offset-2 hover:text-foreground hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>
            )}

            <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {filtered.length === 0 ? (
                <li className="py-6 text-center text-sm text-muted-foreground">
                  No accounts match &ldquo;{query}&rdquo;.
                </li>
              ) : (
                filtered.map((item) => {
                  const checked = selectedIds.has(item.id);
                  const subtitle = isFacebook
                    ? [
                        item.linked_ig_username ? `@${item.linked_ig_username.replace(/^@/, "")}` : null,
                        item.category,
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : [
                        item.username ? `@${item.username.replace(/^@/, "")}` : null,
                        item.page_name ? `Page: ${item.page_name}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ");
                  return (
                    <li key={item.id}>
                      <label
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors",
                          checked
                            ? "border-[#06d002] bg-[#06d002]/10"
                            : "border-border bg-card hover:bg-muted/60",
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggle(item.id)}
                          disabled={submitting}
                        />
                        <Avatar className="size-9 shrink-0">
                          {item.avatar_url && <AvatarImage src={item.avatar_url} alt="" />}
                          <AvatarFallback>
                            {(item.display_name || item.username || "?").slice(0, 1).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {item.display_name || item.username || item.id}
                          </p>
                          {subtitle && (
                            <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
                          )}
                        </div>
                      </label>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          {accounts.length > 0 && (
            <Button
              onClick={handleConfirm}
              disabled={selectedIds.size === 0 || submitting}
              className="gap-1.5"
            >
              {submitting ? <LoadingIcon className="size-4 animate-spin" /> : <CheckIcon className="size-4" />}
              {submitting
                ? "Connecting..."
                : selectedIds.size > 0
                  ? `Connect Selected (${selectedIds.size})`
                  : "Connect Selected"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
