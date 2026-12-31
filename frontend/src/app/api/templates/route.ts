import { NextResponse } from "next/server";

import { fetchBackend } from "@/server/backend-api";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const qs = category ? `?category=${encodeURIComponent(category)}` : "";
  try {
    const res = await fetchBackend(`/templates${qs}`, {
      method: "GET",
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: "Could not load templates" }, { status: 502 });
  }
}
