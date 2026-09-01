import { redirect } from "next/navigation";

/** Rute lama — dialihkan ke halaman admin. */
export default function DailyReportBuktiRedirect() {
  redirect("/daily-report/admin");
}
