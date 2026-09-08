import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { SubmissionSuccessHub } from "@/components/SubmissionSuccessHub";

export const metadata: Metadata = {
  title: "Report Submitted — Branch Reporting",
  description: "Laporan berhasil dikirim. Lanjutkan ke posisi cabang atau dokumentasi.",
};

export default function DailyReportSuccessPage() {
  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 pb-4 pt-6 sm:px-8">
        <Link
          href="/activity/tools"
          className="inline-flex items-center rounded-full bg-white px-3 py-2 shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-[#e4e9ef]"
        >
          <Image
            src="/livin-logo-clean.png"
            alt="livin' by mandiri"
            width={160}
            height={56}
            className="h-8 w-auto object-contain"
            priority
          />
        </Link>
        <p className="text-xs font-semibold tracking-wide text-[#4eb0e5] uppercase">
          Branch Reporting
        </p>
      </div>
      <main className="mx-auto w-full max-w-5xl px-5 pb-16 sm:px-8">
        <SubmissionSuccessHub />
      </main>
    </div>
  );
}
