import type { Metadata } from "next";
import { fetchPublicOperators } from "@/lib/operators-catalog";
import { SoloArtGame } from "@/features/solo/SoloArtGame";

export const metadata: Metadata = {
  title: "Who's That Operator?",
  description:
    "Solo Arknights silhouette guessing game using full E1 and E2 artwork. No login required.",
  alternates: {
    canonical: "/whos-that-operator",
  },
};

export default async function WhosThatOperatorPage() {
  const operators = await fetchPublicOperators();
  const playable = operators.filter(
    (op) => op.isEnabled !== false && (op.e1ImageUrl || op.e2ImageUrl),
  );

  return <SoloArtGame variant="silhouette" operators={playable} />;
}
