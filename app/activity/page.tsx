import type { Metadata } from "next";
import { ActivityShowcase } from "@/components/home/ActivityShowcase";
import { getHomepageData } from "@/lib/homepage-data";

export const metadata: Metadata = {
  title: "Branch Activity Hub — Area Surabaya Pemuda",
  description:
    "Lihat aktivitas dan perkembangan reporting cabang Area Surabaya Pemuda.",
};

export const dynamic = "force-dynamic";

export default async function ActivityHubPage() {
  const initial = await getHomepageData();
  return <ActivityShowcase initial={initial} />;
}
