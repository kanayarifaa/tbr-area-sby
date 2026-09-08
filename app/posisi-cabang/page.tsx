import type { Metadata } from "next";
import { PosisiCabangPanel } from "@/components/PosisiCabangPanel";

export const metadata: Metadata = {
  title: "Branch Position — Merchant Recap DTD + MTD",
  description:
    "Lihat rekap Merchant DTD dan MTD per cabang, sama dengan Excel admin.",
};

type PageProps = {
  searchParams?: Promise<{
    kodeCabang?: string;
    tanggal?: string;
  }>;
};

export default async function PosisiCabangPage({ searchParams }: PageProps) {
  const params = (await searchParams) || {};
  return (
    <div className="min-h-full bg-[#e8eef5]">
      <PosisiCabangPanel
        initialKodeCabang={params.kodeCabang?.trim() || ""}
        initialTanggal={params.tanggal?.trim() || ""}
      />
    </div>
  );
}
