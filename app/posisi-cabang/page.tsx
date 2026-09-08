import type { Metadata } from "next";
import { PosisiCabangPanel } from "@/components/PosisiCabangPanel";

export const metadata: Metadata = {
  title: "Posisi Cabang — Rekap Merchant DTD + MTD",
  description:
    "Rekap Merchant DTD dan MTD per cabang, sama dengan Excel admin.",
};

export default function PosisiCabangPage() {
  return (
    <div className="min-h-full bg-[#e8eef5]">
      <PosisiCabangPanel />
    </div>
  );
}
