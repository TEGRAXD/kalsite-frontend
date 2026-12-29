import type { Metadata } from "next";
import { fetchPublicOperators } from "@/lib/operators-catalog";
import { SoloArtGame } from "@/features/solo/SoloArtGame";

export const metadata: Metadata = {
  title: "Who's That Operator?",
  description:
    "Guess the Arknights Operator from their E1 or E2 silhouette. Daily, Endless, and Custom modes, no login required.",
  alternates: {
    canonical: "/whos-that-operator",
  },
  openGraph: {
    title: "Who's That Operator?",
    description:
      "Guess the Arknights Operator from their E1 or E2 silhouette. Daily, Endless, and Custom modes, no login required.",
    url: "/whos-that-operator",
  },
  twitter: {
    card: "summary_large_image",
    title: "Who's That Operator? | KAL'SITE",
    description:
      "Guess the Arknights Operator from their E1 or E2 silhouette. Daily, Endless, and Custom modes, no login required.",
  },
};

export default async function WhosThatOperatorPage() {
  const operators = await fetchPublicOperators();
  const playable = operators.filter(
    (op) => op.isEnabled !== false && (op.e1ImageUrl || op.e2ImageUrl),
  );

  return <SoloArtGame variant="silhouette" operators={playable} />;
}
