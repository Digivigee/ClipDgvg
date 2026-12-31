import { NextResponse } from "next/server";

import { fetchBackend } from "@/server/backend-api";
import { getServerSession } from "@/server/session";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ selectionId: string }> },
) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ detail: "Please sign in again." }, { status: 401 });
  }
  const { selectionId } = await params;
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(selectionId)) {
    return NextResponse.json({ detail: "Invalid selection ID." }, { status: 400 });
  }
  const upstream = await fetchBackend(`/social/selections/${encodeURIComponent(selectionId)}`, {
    method: "GET",
    userId: session.user.id,
    cache: "no-store",
  });
  const data = await upstream.json().catch(() => ({}));
  return NextResponse.json(data, { status: upstream.status });
}
