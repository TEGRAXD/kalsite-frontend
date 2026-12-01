import type { Metadata } from "next";
import { fetchPublicOperators } from "@/lib/operators-catalog";
import { SoloArtGame } from "@/features/solo/SoloArtGame";

export const metadata: Metadata = {
  title: "Zoom Out",
  description:
    "Solo Arknights zoom-out art reveal game using full E1 and E2 artwork. No login required.",
  alternates: {
    canonical: "/zoom-out",
  },
};

export default async function ZoomOutPage() {
  const operators = await fetchPublicOperators();
  const playable = operators.filter(
    (op) => op.isEnabled !== false && (op.e1ImageUrl || op.e2ImageUrl),
  );

  return <SoloArtGame variant="zoom-out" operators={playable} />;
}
