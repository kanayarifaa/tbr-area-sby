import { NextResponse } from "next/server";
import { getHomepageData } from "@/lib/homepage-data";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const tanggal = url.searchParams.get("tanggal")?.trim() || undefined;
    const data = await getHomepageData(tanggal);
    return NextResponse.json(data);
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Gagal memuat data beranda.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
