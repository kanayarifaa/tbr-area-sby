import { NextResponse } from "next/server";
import { ADMIN_USERNAME_HEADER } from "@/lib/daily-report-admin-auth";
import { verifyAdminAccess } from "@/lib/daily-report-admin-server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const expectedUsername =
    process.env.DAILY_REPORT_ADMIN_USERNAME || "ATF8";
  const username = request.headers.get(ADMIN_USERNAME_HEADER);

  if (username !== expectedUsername) {
    return NextResponse.json(
      { error: "Username atau password salah." },
      { status: 401 },
    );
  }

  const access = verifyAdminAccess(request);

  if (!access.ok) {
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  }

  return NextResponse.json({ ok: true });
}
