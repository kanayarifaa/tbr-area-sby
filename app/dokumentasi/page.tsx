import type { Metadata } from "next";
import { DokumentasiGallery } from "@/components/DokumentasiGallery";

export const metadata: Metadata = {
  title: "Documentation — Daily Activity",
  description:
    "Buat poster Merchant Activity dari foto aktivitas harian cabang Area Surabaya Pemuda.",
};

type PageProps = {
  searchParams?: Promise<{
    kodeCabang?: string;
    tanggal?: string;
  }>;
};

export default async function DokumentasiPage({ searchParams }: PageProps) {
  const params = (await searchParams) || {};
  return (
    <div className="min-h-full bg-[#e8eef5]">
      <DokumentasiGallery
        initialKodeCabang={params.kodeCabang?.trim() || ""}
        initialTanggal={params.tanggal?.trim() || ""}
      />
    </div>
  );
}
