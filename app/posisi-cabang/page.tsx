import type { Metadata } from "next";
import { PosisiCabangPanel } from "@/components/PosisiCabangPanel";

export const metadata: Metadata = {
  title: "Branch Position",
  description: "Posisi cabang berdasarkan aktivitas Merchant.",
};

type PageProps = {
  searchParams?: Promise<{
    kodeCabang?: string;
    tanggal?: string;
    tanggalDari?: string;
    tanggalSampai?: string;
    from?: string;
  }>;
};

export default async function PosisiCabangPage({ searchParams }: PageProps) {
  const params = (await searchParams) || {};
  return (
    <div className="min-h-full bg-[#e8eef5]">
      <PosisiCabangPanel
        initialKodeCabang={params.kodeCabang?.trim() || ""}
        initialTanggal={params.tanggal?.trim() || ""}
        initialTanggalDari={params.tanggalDari?.trim() || ""}
        initialTanggalSampai={params.tanggalSampai?.trim() || ""}
        fromSubmissionSuccess={params.from === "submission-success"}
      />
    </div>
  );
}
