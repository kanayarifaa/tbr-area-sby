import type { Metadata } from "next";
import { DokumentasiGallery } from "@/components/DokumentasiGallery";

export const metadata: Metadata = {
  title: "Dokumentasi Daily Activity",
  description:
    "Galeri foto aktivitas harian cabang Area Surabaya Pemuda per tanggal.",
};

export default function DokumentasiPage() {
  return (
    <div className="min-h-full bg-[#e8eef5]">
      <DokumentasiGallery />
    </div>
  );
}
