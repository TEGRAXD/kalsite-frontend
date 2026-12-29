import OpenGraphImage from "@/app/opengraph-image";

export const runtime = "nodejs";

export async function GET() {
  return OpenGraphImage();
}
