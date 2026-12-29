import type { Metadata } from "next";
import { LandingHero } from "./LandingHero";

export const metadata: Metadata = {
  title: {
    absolute: "KAL'SITE",
  },
  description:
    "Unofficial fan-made web for Arknights mini-games and utilities.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "KAL'SITE",
    description:
      "Unofficial fan-made web for Arknights mini-games and utilities.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "KAL'SITE",
    description:
      "Unofficial fan-made web for Arknights mini-games and utilities.",
  },
};

export default function HomePage() {
  return <LandingHero />;
}
