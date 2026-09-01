export function getAdminPasswordEnv(): string | undefined {
  return (
    process.env.DAILY_REPORT_ADMIN_PASSWORD ||
    process.env.DAILY_REPORT_VIEW_PASSWORD
  );
}

export function verifyAdminAccess(
  request: Request,
): { ok: true } | { ok: false; status: number; error: string } {
  const expected = getAdminPasswordEnv();
  if (!expected) {
    return {
      ok: false,
      status: 503,
      error:
        "Password admin belum dikonfigurasi. Set DAILY_REPORT_ADMIN_PASSWORD di env.",
    };
  }

  const header = request.headers.get("x-daily-report-password");
  const url = new URL(request.url);
  const query = url.searchParams.get("password");

  if (header === expected || query === expected) {
    return { ok: true };
  }

  return { ok: false, status: 401, error: "Password admin salah." };
}
