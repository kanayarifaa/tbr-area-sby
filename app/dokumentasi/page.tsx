import type { Metadata } from "next";
import { DokumentasiGallery } from "@/components/DokumentasiGallery";

export const metadata: Metadata = {
  title: "Documentation — Daily Activity",
  description:
    "Buat poster Merchant Activity dari foto aktivitas harian cabang Area Surabaya Pemuda.",
};

export default function DokumentasiPage() {
  return (
    <div className="min-h-full bg-[#e8eef5]">
      <DokumentasiGallery />
    </div>
  );
}
