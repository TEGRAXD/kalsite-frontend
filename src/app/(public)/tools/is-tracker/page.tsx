import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "IS Tracker",
  description: "Integrated Strategies run log on Kal'site.",
  alternates: {
    canonical: "/tools/is-tracker",
  },
};

export default function IsTrackerPage() {
  return (
    <div className="flex-1 flex flex-col">
      <div className="max-w-6xl mx-auto w-full px-4 py-10 space-y-6">
        <div className="space-y-4 border-b border-[var(--border)] pb-4">
          <Link
            href="/tools"
            className="inline-flex items-center gap-1.5 text-xs tracking-wider text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            TOOLS
          </Link>
          <h1 className="text-3xl font-bold tracking-tight">IS TRACKER</h1>
        </div>

        <div className="border border-dashed border-[var(--border)] bg-[var(--card)] p-8 text-xs text-[var(--muted-foreground)] flex items-center gap-2">
          <span>Please remind me to finish this.</span>
          <Image
            src="/emoji_m3_angel.png"
            alt="Mon3tr angel emoji"
            width={24}
            height={24}
            className="h-6 w-6 object-contain inline-block shrink-0"
          />
        </div>
      </div>
    </div>
  );
}
