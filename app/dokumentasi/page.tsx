import type { Metadata } from "next";
import { DokumentasiGallery } from "@/components/DokumentasiGallery";

export const metadata: Metadata = {
  title: "Merchant Documentation — Area Surabaya Pemuda",
  description: "Dokumentasi aktivitas Merchant dari seluruh cabang.",
};

type PageProps = {
  searchParams?: Promise<{
    kodeCabang?: string;
    tanggal?: string;
    from?: string;
  }>;
};

export default async function DokumentasiPage({ searchParams }: PageProps) {
  const params = (await searchParams) || {};
  return (
    <div className="min-h-full bg-[#e8eef5]">
      <DokumentasiGallery
        initialKodeCabang={params.kodeCabang?.trim() || ""}
        initialTanggal={params.tanggal?.trim() || ""}
        fromSubmissionSuccess={params.from === "submission-success"}
      />
    </div>
  );
}
