import { NextResponse } from "next/server";

export const runtime = "nodejs";

function allowedImageHost(hostname: string): boolean {
  const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (configured) {
    try {
      const allowed = new URL(configured).hostname.toLowerCase();
      if (hostname === allowed || hostname.endsWith(`.${allowed}`)) {
        return true;
      }
    } catch {
      // fall through
    }
  }
  // Supabase storage / project hosts
  return (
    hostname.endsWith(".supabase.co") ||
    hostname.endsWith(".supabase.in") ||
    hostname === "127.0.0.1" ||
    hostname === "localhost"
  );
}

/** Proxy gambar dokumentasi (same-origin) agar unduhan feed PNG tidak kena CORS. */
export async function GET(request: Request) {
  try {
    const raw = new URL(request.url).searchParams.get("url")?.trim();
    if (!raw) {
      return NextResponse.json({ error: "url wajib." }, { status: 400 });
    }

    let target: URL;
    try {
      target = new URL(raw);
    } catch {
      return NextResponse.json({ error: "url tidak valid." }, { status: 400 });
    }

    if (target.protocol !== "http:" && target.protocol !== "https:") {
      return NextResponse.json(
        { error: "protokol tidak diizinkan." },
        { status: 400 },
      );
    }

    if (!allowedImageHost(target.hostname.toLowerCase())) {
      return NextResponse.json(
        { error: "host gambar tidak diizinkan." },
        { status: 403 },
      );
    }

    const upstream = await fetch(target.toString(), {
      headers: { Accept: "image/*,*/*" },
      redirect: "follow",
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { error: "Gagal mengambil gambar." },
        { status: 502 },
      );
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return NextResponse.json(
        { error: "Sumber bukan gambar." },
        { status: 400 },
      );
    }

    return new NextResponse(upstream.body, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "Access-Control-Allow-Origin": "*",
        "Cross-Origin-Resource-Policy": "cross-origin",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat gambar." },
      { status: 500 },
    );
  }
}
