import { NextResponse } from "next/server";

import { fetchBackend } from "@/server/backend-api";
import { getServerSession } from "@/server/session";

const DEFAULT_REDIRECT_URI = "https://clip.digivigee.com/api/social/callback/youtube";

export async function GET() {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Unauthorized", configured: false, connected: false },
      { status: 401 },
    );
  }

  try {
    const [providersRes, connectionsRes] = await Promise.all([
      fetchBackend("/social/providers", {
        method: "GET",
        userId: session.user.id,
        cache: "no-store",
      }),
      fetchBackend("/social/connections", {
        method: "GET",
        userId: session.user.id,
        cache: "no-store",
      }),
    ]);

    const providersData = providersRes.ok ? await providersRes.json() : {};
    const connectionsData = connectionsRes.ok ? await connectionsRes.json() : {};

    const providers = Array.isArray(providersData?.providers) ? providersData.providers : [];
    const youtubeProvider = providers.find((item: { provider?: string }) => item?.provider === "youtube");
    const connections = Array.isArray(connectionsData?.connections) ? connectionsData.connections : [];
    const youtubeAccounts = connections.filter(
      (item: { provider?: string; status?: string }) =>
        item?.provider === "youtube" && item?.status !== "revoked",
    );

    return NextResponse.json({
      enabled: Boolean(providersData?.enabled),
      configured: Boolean(youtubeProvider?.configured),
      connected: youtubeAccounts.length > 0,
      can_schedule: Boolean(providersData?.can_schedule),
      redirect_uri: process.env.YOUTUBE_REDIRECT_URI || DEFAULT_REDIRECT_URI,
      accounts: youtubeAccounts,
    });
  } catch {
    return NextResponse.json(
      {
        error: "Could not load YouTube connection status",
        configured: false,
        connected: false,
      },
      { status: 502 },
    );
  }
}
