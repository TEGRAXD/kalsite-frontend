import type { Metadata } from "next";
import { fetchPublicOperators } from "@/lib/operators-catalog";
import { SoloArtGame } from "@/features/solo/SoloArtGame";

export const metadata: Metadata = {
  title: "Zoom Out",
  description: "Guess the Arknights operator from zoomed-in artwork.",
  alternates: {
    canonical: "/zoom-out",
  },
  openGraph: {
    title: "Zoom Out",
    description: "Guess the Arknights operator from zoomed-in artwork.",
    url: "/zoom-out",
  },
  twitter: {
    card: "summary_large_image",
    title: "Zoom Out | KAL'SITE",
    description: "Guess the Arknights operator from zoomed-in artwork.",
  },
};

export default async function ZoomOutPage() {
  const operators = await fetchPublicOperators();
  const playable = operators.filter(
    (op) => op.isEnabled !== false && (op.e1ImageUrl || op.e2ImageUrl),
  );

  return <SoloArtGame variant="zoom-out" operators={playable} />;
}
