import { NextResponse } from "next/server";

import { createTextProxyResponse, fetchBackend } from "@/server/backend-api";
import { getServerSession } from "@/server/session";

const SAFE_CLIP_ID = /^[A-Za-z0-9_-]{1,64}$/;

async function proxyMetadataRequest(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!SAFE_CLIP_ID.test(id)) {
    return NextResponse.json({ detail: "Invalid clip ID" }, { status: 400 });
  }

  const body =
    request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await request.text();

  const upstream = await fetchBackend(`/clips/${encodeURIComponent(id)}/metadata`, {
    method: request.method,
    userId: session.user.id,
    extraHeaders: body
      ? { "Content-Type": request.headers.get("content-type") || "application/json" }
      : undefined,
    body,
    cache: "no-store",
  });

  return createTextProxyResponse(upstream);
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return proxyMetadataRequest(request, context);
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return proxyMetadataRequest(request, context);
}
