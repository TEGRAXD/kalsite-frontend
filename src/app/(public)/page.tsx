import type { Metadata } from "next";
import { LandingHero } from "./LandingHero";

export const metadata: Metadata = {
  title: {
    absolute: "KAL'SITE — Arknights Games, Operators & Tools",
  },
  description:
    "Arknights web hub: Guess Who Am I, Zoom Out, Who's That Operator, Operator index, and tools like Holemore (Weedy single push Highmore).",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Arknights Games, Operators & Tools",
    description:
      "Guess Who Am I, Zoom Out, Who's That Operator, Operator index, and tools like Holemore (Weedy single push Highmore).",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "KAL'SITE — Arknights Games, Operators & Tools",
    description:
      "Guess Who Am I, Zoom Out, Who's That Operator, Operator index, and tools like Holemore (Weedy single push Highmore).",
  },
};

export default function HomePage() {
  return <LandingHero />;
}
