import HolemoreOpenGraphImage from "@/app/(public)/tools/holemore/opengraph-image";

export const runtime = "nodejs";

export async function GET() {
  return HolemoreOpenGraphImage();
}
