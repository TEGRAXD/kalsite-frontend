import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

const SECTIONS = [
  {
    href: "/games",
    label: "Games",
    detail: "Arknights mini-games",
  },
  {
    href: "/operators",
    label: "Operators",
    detail: "Operator database",
  },
  {
    href: "/tools",
    label: "Tools",
    detail: "Calculators & utilities",
  },
] as const;

export function LandingHero() {
  return (
    <section
      aria-label="Kal'site landing"
      className="relative flex-1 flex flex-col justify-between overflow-hidden bg-[var(--background)]"
    >
      {/* FULL-BLEED GRAPHIC BACKGROUND LAYERS */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none overflow-hidden"
      >
        {/* Subtle 40px architectural grid */}
        <div
          className="absolute inset-0 opacity-[0.07] dark:opacity-[0.09]"
          style={{
            backgroundImage:
              "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Ambient emerald lighting behind the character silhouette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 72% 46%, color-mix(in srgb, var(--primary) 18%, transparent), transparent 58%)",
          }}
        />

        {/* Oversized faint display watermark */}
        <div className="absolute -left-4 bottom-24 sm:bottom-20 overflow-hidden">
          <span className="block text-[7rem] sm:text-[11rem] lg:text-[14rem] font-black uppercase tracking-[0.06em] leading-none text-[var(--foreground)]/[0.035] whitespace-nowrap">
            KAL&apos;SITE
          </span>
        </div>

        {/* Kal'tsit Esperanta E2 full-bleed atmospheric background (static from /public) */}
        <div
          className="absolute inset-y-0 right-[-12%] sm:right-[-4%] lg:right-0 w-[115%] sm:w-[82%] lg:w-[68%] flex items-center justify-end"
          style={{
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 26%, rgba(0,0,0,1) 58%, rgba(0,0,0,0.9) 100%)",
            maskImage:
              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 26%, rgba(0,0,0,1) 58%, rgba(0,0,0,0.9) 100%)",
          }}
        >
          <Image
            src="/kaltsit-esperanta-e2.webp"
            alt=""
            width={1600}
            height={1600}
            priority
            quality={90}
            className="h-full w-full object-contain object-right opacity-[1] dark:opacity-[1] dark:opacity-[1] origin-[52%_48%] translate-x-[15%] scale-[4] sm:origin-[62%_48%] sm:translate-y-[3%] sm:scale-[3.5] lg:origin-[80%_48%] lg:translate-y-[3%] lg:scale-[2.5]"
          />
        </div>

        {/* Soft bottom & left readability scrim */}
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--background)] via-[var(--background)]/75 to-transparent lg:w-3/5" />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/75 to-transparent" />

        {/* Minimal corner registration hairlines */}
        <div className="hidden sm:block absolute top-6 left-6 h-4 w-4 border-t border-l border-[var(--border)]" />
        <div className="hidden sm:block absolute top-6 right-6 h-4 w-4 border-t border-r border-[var(--border)]" />
      </div>

      {/* FOREGROUND HERO CONTENT */}
      <div className="relative z-10 flex-1 flex items-center">
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-16 sm:py-24">
          <div className="max-w-xl space-y-7">
            <div className="space-y-3.5">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-[0.06em] leading-[0.95] text-[var(--foreground)]">
                KAL&apos;<span className="text-[var(--primary)]">SITE</span>
              </h1>
              <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed max-w-md">
                Unofficial fan-made web for Arknights mini-games and utilities.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/games"
                className="inline-flex items-center gap-2 h-11 px-6 bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold text-xs uppercase tracking-[0.18em] border border-[var(--primary)] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                Play Games
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/operators"
                className="inline-flex items-center gap-2 h-11 px-5 border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] font-semibold text-xs uppercase tracking-[0.16em] hover:border-[var(--primary)] hover:text-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                Operators
              </Link>

              <Link
                href="/tools"
                className="inline-flex items-center gap-2 h-11 px-5 border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] font-semibold text-xs uppercase tracking-[0.16em] hover:border-[var(--primary)] hover:text-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                Tools
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM INDEX STRIP */}
      {/* <div className="relative z-10 border-t border-[var(--border)] bg-[var(--card)]">
        <div className="max-w-6xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
          <nav
            aria-label="Site sections"
            className="md:col-span-9 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]"
          >
            {SECTIONS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group px-5 py-4 flex items-center justify-between gap-3 hover:bg-[var(--secondary)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)]"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--foreground)] group-hover:text-[var(--primary)]">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    {item.detail}
                  </p>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)] group-hover:text-[var(--primary)]" />
              </Link>
            ))}
          </nav>

          <Link
            href="/operators/kaltsit-esperanta"
            className="md:col-span-3 group px-5 py-4 flex items-center justify-between gap-3 hover:bg-[var(--secondary)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)]"
          >
            <div className="space-y-0.5 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                Background Art
              </p>
              <p className="text-xs font-semibold text-[var(--foreground)] group-hover:text-[var(--primary)] truncate">
                Kal&apos;tsit Esperanta
              </p>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)] group-hover:text-[var(--primary)]" />
          </Link>
        </div>
      </div> */}
    </section>
  );
}
