import { OG_SIZE, renderOgTemplate } from "@/lib/og-template";

export const runtime = "nodejs";
export const alt =
  "KAL'SITE · Unofficial fan-made web for Arknights mini-games and utilities.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderOgTemplate({
    title: { lead: "KAL'", accent: "SITE" },
    description:
      "Unofficial fan-made web for Arknights mini-games and utilities.",
    footer: "kalsite.me",
    art: {
      publicFile: "kaltsit-esperanta-e2.webp",
      width: 1420,
      height: 1420,
      right: -300,
      top: -380,
      fit: "contain",
    },
  });
}
