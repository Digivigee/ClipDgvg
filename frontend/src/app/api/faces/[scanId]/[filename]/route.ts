import { NextResponse } from "next/server";

import { fetchBackend } from "@/server/backend-api";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ scanId: string; filename: string }> },
) {
  const { scanId, filename } = await params;
  if (!/^[A-Za-z0-9_-]+$/.test(scanId) || !/^person_\d{1,2}\.jpg$/.test(filename)) {
    return new NextResponse("Not found", { status: 404 });
  }
  try {
    const res = await fetchBackend(`/faces/${encodeURIComponent(scanId)}/${encodeURIComponent(filename)}`, {
      method: "GET",
      cache: "force-cache",
    });
    if (!res.ok) {
      return new NextResponse("Not found", { status: res.status });
    }
    const buf = await res.arrayBuffer();
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new NextResponse("Unavailable", { status: 502 });
  }
}
