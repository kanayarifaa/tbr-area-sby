import type { Metadata } from "next";
import { PosisiCabangPanel } from "@/components/PosisiCabangPanel";

export const metadata: Metadata = {
  title: "Branch Position — Merchant Recap DTD + MTD",
  description:
    "Lihat rekap Merchant DTD dan MTD per cabang, sama dengan Excel admin.",
};

export default function PosisiCabangPage() {
  return (
    <div className="min-h-full bg-[#e8eef5]">
      <PosisiCabangPanel />
    </div>
  );
}
