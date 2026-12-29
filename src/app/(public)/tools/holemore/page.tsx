import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { WeedyHighmoreTool } from "@/features/tools/weedy-highmore/WeedyHighmoreTool";
import { resolveHolemoreVideos } from "@/features/tools/weedy-highmore/videos";

export const metadata: Metadata = {
  title: "Holemore",
  description:
    "Weedy single-pushing Highmore timing calculator.",
  alternates: {
    canonical: "/tools/holemore",
  },
  openGraph: {
    title: "Holemore · Weedy single push Highmore",
    description:
      "Weedy single push Highmore timing calculator for IS3 Curse of Cognition, with difficulty, relics, Mod X SP checks, and stage map.",
    url: "/tools/holemore",
  },
  twitter: {
    card: "summary_large_image",
    title: "Holemore · Weedy single push Highmore | KAL'SITE",
    description:
      "Weedy single push Highmore timing calculator.",
  },
};

export default async function WeedySinglePushHighmorePage() {
  const videos = await resolveHolemoreVideos();

  return (
    <div className="flex-1 flex flex-col">
      <div className="max-w-6xl mx-auto w-full px-4 py-8 sm:py-10 space-y-6">
        <header className="space-y-3 border-b border-[var(--border)] pb-4">
          <Link
            href="/tools"
            className="inline-flex items-center gap-1.5 text-xs tracking-wider text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            TOOLS
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              HOLEMORE
            </h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Highmore single-push
            </p>
          </div>
        </header>

        <section aria-label="Introduction" className="space-y-4">
          <p className="text-xs sm:text-[13px] text-[var(--foreground)] leading-relaxed max-w-4xl">
            Weedy single-pushing Highmore into the hole clears her in Phase 1
            and skips Phase 2 completely, avoiding her Low-Altitude Hovering,
            multi-target hits, heavy ASPD debuff, and getting overrun by elites.
            One of the main popularizers of this tech is{" "}
            <a
              href="https://space.bilibili.com/290706680"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
            >
              Vaporvenus
            </a>{" "}
            (
            <a
              href="https://arknightspvp.miraheze.org/wiki/Skywalking_Global_League_1"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--muted-foreground)] underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
            >
              Skywalking Global League 1
            </a>{" "}
            champion).
          </p>

          <div className="space-y-1 max-w-4xl">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--primary)]">
              Future Relevance
            </h2>
            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
              <Link
                href="/operators/clementia"
                className="text-[var(--foreground)] underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
              >
                Clementia
              </Link>{" "}
              can pull off a similar push at just E1 instead of needing a maxed
              Weedy, but Weedy is still brought for IS3 no-feed Ending 4 runs,
              so this tech is still relevant.
            </p>
          </div>
        </section>

        <WeedyHighmoreTool videos={videos} />
      </div>
    </div>
  );
}
