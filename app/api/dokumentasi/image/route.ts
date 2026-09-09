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
  return (
    hostname.endsWith(".supabase.co") ||
    hostname.endsWith(".supabase.in") ||
    hostname === "127.0.0.1" ||
    hostname === "localhost"
  );
}

async function fetchAllowedImage(target: URL): Promise<Response> {
  // Manual redirects so every hop stays on an allowlisted host.
  let current = target;
  for (let hop = 0; hop < 3; hop++) {
    if (
      current.protocol !== "http:" &&
      current.protocol !== "https:"
    ) {
      throw new Error("protokol tidak diizinkan.");
    }
    if (!allowedImageHost(current.hostname.toLowerCase())) {
      throw new Error("host gambar tidak diizinkan.");
    }

    const upstream = await fetch(current.toString(), {
      headers: { Accept: "image/*,*/*" },
      redirect: "manual",
    });

    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get("location");
      if (!location) {
        throw new Error("redirect tanpa lokasi.");
      }
      current = new URL(location, current);
      continue;
    }

    return upstream;
  }
  throw new Error("terlalu banyak redirect.");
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

    let upstream: Response;
    try {
      upstream = await fetchAllowedImage(target);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Gagal mengambil gambar.";
      const status = message.includes("tidak diizinkan") ? 403 : 502;
      return NextResponse.json({ error: message }, { status });
    }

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
