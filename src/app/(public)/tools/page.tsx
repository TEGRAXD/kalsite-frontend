import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export const metadata: Metadata = {
    title: "Tools",
    description: "Arknights tools and utilities on Kal'site.",
    alternates: {
        canonical: "/tools",
    },
    openGraph: {
        title: "Tools",
        description: "Arknights tools and utilities on Kal'site.",
        url: "/tools",
    },
    twitter: {
        card: "summary_large_image",
        title: "Tools | KAL'SITE",
        description: "Arknights tools and utilities on Kal'site.",
    },
};

export default function ToolsPage() {
    return (
        <div className="flex-1 flex flex-col">
            <div className="max-w-6xl mx-auto w-full px-4 py-12 space-y-8">
                <header className="border-b border-[var(--border)] pb-4">
                    <h1 className="text-3xl font-bold tracking-tight">TOOLS</h1>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* IS TRACKER */}
                    <Link
                        href="/tools/is-tracker"
                        className="group relative min-h-[176px] sm:min-h-[192px] border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] overflow-hidden flex flex-col justify-end p-5 transition-colors hover:border-[var(--primary)]/80"
                    >
                        <Image
                            src="/is3-bg.webp"
                            alt="Integrated Strategies - From Sea Blue to Deep Blue"
                            fill
                            sizes="(max-width: 768px) 100vw, 50vw"
                            quality={90}
                            loading="eager"
                            style={{
                                maskImage: "linear-gradient(to right, transparent 0%, black 38%)",
                                WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 38%)",
                            }}
                            className="pointer-events-none select-none object-cover object-center transition-transform duration-500 group-hover:scale-[1.03] translate-x-24"
                        />

                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--card)] via-[var(--card)]/60 to-transparent"
                        />

                        <img
                            src="/is-logo.svg"
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none select-none dark:invert absolute -left-18 top-1/2 -translate-y-1/2 h-44 w-44 sm:h-52 sm:w-52 opacity-[0.08] dark:opacity-[0.12] transition-transform duration-500 group-hover:scale-[1.03]"
                        />

                        <div className="relative z-10 flex items-end justify-between gap-4">
                            <div className="space-y-1">
                                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                                    IS TRACKER
                                </h2>
                                <p className="text-xs text-[var(--muted-foreground)]">
                                    Integrated Strategies run log.
                                </p>
                            </div>
                            <ArrowUpRight className="h-5 w-5 shrink-0 text-[var(--muted-foreground)] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--primary)]" />
                        </div>
                    </Link>

                    {/* HOLEMORE */}
                    <Link
                        href="/tools/holemore"
                        className="group relative min-h-[176px] sm:min-h-[192px] border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] overflow-hidden flex flex-col justify-end p-5 transition-colors hover:border-[var(--primary)]/80"
                    >
                        <Image
                            src="/weedy-e2-bg.webp"
                            alt="Weedy E2"
                            fill
                            sizes="(max-width: 768px) 100vw, 50vw"
                            quality={90}
                            loading="eager"
                            style={{
                                maskImage: "linear-gradient(to right, transparent 0%, black 38%)",
                                WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 38%)",
                            }}
                            className="pointer-events-none select-none object-cover object-[50%_30%] translate-x-32 sm:translate-x-50 scale-150 transition-transform duration-500 group-hover:scale-[1.6]"
                        />

                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--card)] via-[var(--card)]/60 to-transparent"
                        />

                        <div className="relative z-10 flex items-end justify-between gap-4">
                            <div className="space-y-1">
                                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                                    HOLEMORE
                                </h2>
                                <p className="text-xs text-[var(--muted-foreground)]">
                                    Highmore single push calculator.
                                </p>
                            </div>
                            <ArrowUpRight className="h-5 w-5 shrink-0 text-[var(--muted-foreground)] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--primary)]" />
                        </div>
                    </Link>
                </div>
            </div>
        </div>
    );
}
