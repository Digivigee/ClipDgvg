"use client";

import { Suspense, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AlertIcon, PlusIcon, RefreshIcon, SuccessIcon } from "@/components/icons";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SocialAccountPickerModal } from "@/components/social-account-picker-modal";
import { SocialProviderIcon } from "@/components/social-provider-icon";
import { YouTubeSmallIcon } from "@/components/youtube-icon";
import { PAGE_NARROW, PageHeader } from "@/components/app/page";
import { intlLocale } from "@/i18n/config";
import { useSession } from "@/lib/auth-client";
import { timeAgo } from "@/lib/generations";
import { socialSettingsKeys, useSocialSettings } from "@/lib/queries/settings-social";
import {
  DEFAULT_TIMEZONE,
  PROVIDER_LABELS,
  connectionLabel,
  connectionProfileUrl,
  type SocialConnection,
  type SocialProviderId,
} from "@/lib/social";

const PLATFORMS: { id: SocialProviderId; name: string; description: string; connectLabel: string }[] = [
  {
    id: "youtube",
    name: "YouTube Shorts",
    description: "Connect your Google / YouTube channel to publish and schedule vertical Shorts directly.",
    connectLabel: "Connect",
  },
  {
    id: "facebook",
    name: "Facebook Page",
    description: "Connect your managed Facebook Page via Meta Unified Login to publish and schedule Reels directly.",
    connectLabel: "Connect Facebook Page",
  },
  {
    id: "instagram",
    name: "Instagram Reels",
    description: "Connect your Instagram Business or Creator account to publish and schedule Reels directly. Connects via Meta/Facebook login.",
    connectLabel: "Connect",
  },
];

function ConnectionStatusBadge({ status }: { status: SocialConnection["status"] }) {
  const t = useTranslations("social");
  if (status === "reauth_required") {
    return <Badge variant="destructive">{t("page.reconnectNeeded")}</Badge>;
  }
  return (
    <Badge className="border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-[#06d002]">
      Connected
    </Badge>
  );
}

function PageSkeleton() {
  return (
    <main className={PAGE_NARROW}>
      <Skeleton className="h-64 w-full" />
    </main>
  );
}

function SocialSettingsContent() {
  const t = useTranslations("social");
  const locale = useLocale();
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const settings = useSocialSettings(session?.user?.id, t("page.loadError"));
  const connections = (settings.data?.connections ?? []).filter(
    (connection) =>
      connection.provider === "youtube" ||
      connection.provider === "facebook" ||
      connection.provider === "instagram",
  );
  const isFetching = settings.isPending;
  const [actionError, setError] = useState<string | null>(null);
  const error = actionError ?? (settings.isError ? settings.error.message || t("page.loadError") : null);
  const [notice, setNotice] = useState<string | null>(null);
  const [retryProvider, setRetryProvider] = useState<"facebook" | "instagram" | null>(null);
  const [pickerProvider, setPickerProvider] = useState<"facebook" | "instagram" | null>(null);
  const [pickerSelectionId, setPickerSelectionId] = useState<string | null>(null);

  // Surface the result of an OAuth round-trip (or open the Meta picker modal), then clean the URL.
  useEffect(() => {
    const select = searchParams.get("select");
    const sid = searchParams.get("sid");
    if ((select === "facebook" || select === "instagram") && sid) {
      setPickerProvider(select);
      setPickerSelectionId(sid);
      router.replace("/settings/social");
      return;
    }
    const connected = searchParams.get("connected");
    const account = searchParams.get("account");
    const count = Number(searchParams.get("count") || "1");
    const oauthError = searchParams.get("error");
    const retry = searchParams.get("retry");
    if (!connected && !oauthError) return;
    if (connected === "youtube" || connected === "facebook" || connected === "instagram") {
      const label = PROVIDER_LABELS[connected];
      const message =
        count > 1
          ? connected === "facebook"
            ? `${count} Facebook Pages connected!`
            : `${count} ${label} accounts connected!`
          : account
            ? `${label} connected as ${account}!`
            : `${label} connected!`;
      setNotice(message);
      setRetryProvider(null);
      toast.success(message);
    }
    if (oauthError) {
      setError(oauthError);
      setRetryProvider(retry === "facebook" || retry === "instagram" ? retry : null);
      toast.error(oauthError);
    }
    router.replace("/settings/social");
  }, [searchParams, router]);

  const disconnect = useMutation({
    mutationFn: async (connection: SocialConnection) => {
      const response = await fetch(`/api/social/connections/${connection.id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.detail || t("page.disconnectError"));
      }
      return connection;
    },
    onMutate: () => setError(null),
    onSuccess: (connection) => {
      toast.success(`${PROVIDER_LABELS[connection.provider]} disconnected.`);
      return queryClient.invalidateQueries({ queryKey: socialSettingsKeys.all });
    },
    onError: (err) => setError(err instanceof Error ? err.message : t("page.disconnectError")),
  });
  const disconnectingId = disconnect.isPending ? disconnect.variables.id : null;

  const handleDisconnect = (connection: SocialConnection) => {
    const confirmKey = connection.provider === "youtube" ? "page.disconnectConfirmYoutube" : "page.disconnectConfirm";
    if (!window.confirm(t(confirmKey, { account: connectionLabel(connection) }))) {
      return;
    }
    disconnect.mutate(connection);
  };

  if (isPending) {
    return <PageSkeleton />;
  }

  if (!session?.user) {
    return (
      <main className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="mb-4 text-muted-foreground">{t("page.signInBody")}</p>
        <Link href="/sign-in">
          <Button>{t("page.signIn")}</Button>
        </Link>
      </main>
    );
  }

  const dateFormat = new Intl.DateTimeFormat(intlLocale(locale), {
    dateStyle: "medium",
    timeZone: DEFAULT_TIMEZONE,
  });

  return (
    <main className={PAGE_NARROW}>
      <PageHeader
        title="Social accounts"
        description="Connect your YouTube Shorts, Facebook Page, or Instagram Reels account with one click to publish and schedule clips directly from DigiClip."
      />

      <div className="mt-8 space-y-3 empty:hidden">
        {error && (
          <Alert variant="destructive">
            <AlertIcon className="h-4 w-4" />
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              {retryProvider && (
                <Button asChild size="sm" variant="outline" className="shrink-0 gap-1.5 border-destructive/40 text-foreground">
                  <a href={`/api/social/connect/${retryProvider}`}>
                    <RefreshIcon className="size-3.5" />
                    Reconnect
                  </a>
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}
        {notice && (
          <Alert>
            <SuccessIcon className="h-4 w-4" />
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        )}
      </div>

      <div className="mt-10">
        <section data-tour="social-connect" aria-label="Social accounts">
          {isFetching ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <>
              {connections.length === 0 && (
                <p className="mb-6 text-sm text-muted-foreground">No accounts connected yet.</p>
              )}
              <ul className="space-y-6">
                {PLATFORMS.map(({ id, name, description, connectLabel }) => {
                  const accounts = connections.filter((connection) => connection.provider === id);
                  return (
                    <li key={id} className="rounded-xl border bg-card p-5">
                      <div className="flex flex-wrap items-start gap-3">
                        <span aria-hidden className="mt-0.5 flex w-6 shrink-0 justify-center">
                          {id === "youtube" ? (
                            <YouTubeSmallIcon size={14} href={null} />
                          ) : (
                            <SocialProviderIcon provider={id} className="size-5" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[15px] font-semibold">{name}</h3>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
                        </div>
                        <Button
                          asChild
                          size="sm"
                          variant={accounts.length > 0 ? "outline" : "default"}
                          className="shrink-0"
                        >
                          <a href={`/api/social/connect/${id}`}>
                            <PlusIcon className="size-4" />
                            {connectLabel}
                          </a>
                        </Button>
                      </div>

                      {accounts.length > 0 && (
                        <ul className="mt-4 space-y-2 border-t pt-4">
                          {accounts.map((connection) => {
                            const profile = connectionProfileUrl(connection);
                            return (
                              <li key={connection.id} className="flex flex-wrap items-center gap-3 py-1">
                                <Avatar className="h-9 w-9">
                                  {connection.avatar_url && <AvatarImage src={connection.avatar_url} alt="" />}
                                  <AvatarFallback>
                                    {(connection.display_name || connection.username || "?").slice(0, 1).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                                    {profile ? (
                                      <a
                                        href={profile}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="truncate underline-offset-4 hover:underline"
                                      >
                                        {connectionLabel(connection)}
                                      </a>
                                    ) : (
                                      <span className="truncate">{connectionLabel(connection)}</span>
                                    )}
                                    <ConnectionStatusBadge status={connection.status} />
                                  </div>
                                  {connection.provider === "youtube" && connection.last_refreshed_at ? (
                                    <p className="mt-0.5 text-xs text-muted-foreground" data-testid="connection-updated">
                                      {t("page.channelUpdated", { ago: timeAgo(connection.last_refreshed_at, locale) })}
                                    </p>
                                  ) : connection.created_at ? (
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                      {t("page.connectedOn", { date: dateFormat.format(new Date(connection.created_at)) })}
                                    </p>
                                  ) : null}
                                  {connection.status === "reauth_required" && connection.last_error && (
                                    <p className="mt-1 text-xs text-destructive">{connection.last_error}</p>
                                  )}
                                </div>
                                {connection.status === "reauth_required" && (
                                  <Button asChild size="sm" variant="outline">
                                    <a href={`/api/social/connect/${connection.provider}`}>
                                      <RefreshIcon className="size-4" />
                                      Reconnect
                                    </a>
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                  disabled={disconnectingId === connection.id}
                                  onClick={() => handleDisconnect(connection)}
                                >
                                  Disconnect
                                </Button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      </div>
      <SocialAccountPickerModal
        provider={pickerProvider}
        selectionId={pickerSelectionId}
        onClose={() => {
          setPickerProvider(null);
          setPickerSelectionId(null);
        }}
        onConnected={(connectedProvider, count, firstName) => {
          const label = PROVIDER_LABELS[connectedProvider];
          const message =
            count > 1
              ? connectedProvider === "facebook"
                ? `${count} Facebook Pages connected!`
                : `${count} ${label} accounts connected!`
              : firstName
                ? `${label} connected as ${firstName}!`
                : `${label} connected!`;
          setPickerProvider(null);
          setPickerSelectionId(null);
          setError(null);
          setRetryProvider(null);
          setNotice(message);
          toast.success(message);
          void queryClient.invalidateQueries({ queryKey: socialSettingsKeys.all });
        }}
      />
    </main>
  );
}

export default function SocialSettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SocialSettingsContent />
    </Suspense>
  );
}
