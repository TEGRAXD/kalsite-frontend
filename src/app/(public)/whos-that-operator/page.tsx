import type { Metadata } from "next";
import { fetchPublicOperators } from "@/lib/operators-catalog";
import { SoloArtGame } from "@/features/solo/SoloArtGame";

export const metadata: Metadata = {
  title: "Who's That Operator?",
  description: "Guess the Arknights operator from their silhouette.",
  alternates: {
    canonical: "/whos-that-operator",
  },
  openGraph: {
    title: "Who's That Operator?",
    description: "Guess the Arknights operator from their silhouette.",
    url: "/whos-that-operator",
  },
  twitter: {
    card: "summary_large_image",
    title: "Who's That Operator? | KAL'SITE",
    description: "Guess the Arknights operator from their silhouette.",
  },
};

export default async function WhosThatOperatorPage() {
  const operators = await fetchPublicOperators();
  const playable = operators.filter(
    (op) => op.isEnabled !== false && (op.e1ImageUrl || op.e2ImageUrl),
  );

  return <SoloArtGame variant="silhouette" operators={playable} />;
}
