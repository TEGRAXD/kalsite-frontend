import { OG_SIZE, renderOgTemplate } from "@/lib/og-template";

export const runtime = "nodejs";
export const alt = "Holemore · Highmore single push calculator";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function HolemoreOpenGraphImage() {
  return renderOgTemplate({
    section: "TOOLS",
    title: "HOLEMORE",
    description: "Weedy single-pushing Highmore timing calculator.",
    footer: "kalsite.me/tools/holemore",
    art: {
      publicFile: "weedy-e2-bg.webp",
      width: 1120,
      height: 1120,
      right: -160,
      top: -190,
      fit: "cover",
    },
  });
}
