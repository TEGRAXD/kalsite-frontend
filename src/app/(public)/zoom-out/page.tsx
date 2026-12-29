import type { Metadata } from "next";
import { fetchPublicOperators } from "@/lib/operators-catalog";
import { SoloArtGame } from "@/features/solo/SoloArtGame";

export const metadata: Metadata = {
  title: "Zoom Out",
  description:
    "Guess the Arknights Operator from zoomed-in E1 and E2 artwork. Daily, Endless, and Custom modes, no login required.",
  alternates: {
    canonical: "/zoom-out",
  },
  openGraph: {
    title: "Zoom Out",
    description:
      "Guess the Arknights Operator from zoomed-in E1 and E2 artwork. Daily, Endless, and Custom modes, no login required.",
    url: "/zoom-out",
  },
  twitter: {
    card: "summary_large_image",
    title: "Zoom Out | KAL'SITE",
    description:
      "Guess the Arknights Operator from zoomed-in E1 and E2 artwork. Daily, Endless, and Custom modes, no login required.",
  },
};

export default async function ZoomOutPage() {
  const operators = await fetchPublicOperators();
  const playable = operators.filter(
    (op) => op.isEnabled !== false && (op.e1ImageUrl || op.e2ImageUrl),
  );

  return <SoloArtGame variant="zoom-out" operators={playable} />;
}
