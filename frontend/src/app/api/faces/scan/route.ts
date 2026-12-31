import { NextResponse } from "next/server";

import { fetchBackend } from "@/server/backend-api";
import { getServerSession } from "@/server/session";

export async function POST(request: Request) {
  const session = await getServerSession();
  const body = await request.text();
  try {
    const res = await fetchBackend("/faces/scan", {
      method: "POST",
      userId: session?.user?.id,
      extraHeaders: { "Content-Type": "application/json" },
      body: body || "{}",
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      {
        scan_id: null,
        duration_seconds: 0,
        width: 0,
        height: 0,
        faces: [],
        message: "Could not scan faces automatically — Auto Active Speaker tracking will be used.",
      },
      { status: 200 },
    );
  }
}
