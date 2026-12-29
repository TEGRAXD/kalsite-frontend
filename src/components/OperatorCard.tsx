"use client";

import { useState } from "react";
import { resolveAssetUrl } from "@/lib/constants";
import type { PublicOperatorCard } from "@/lib/types";

const CLASS_COLORS: Record<string, string> = {
  Vanguard:
    "text-cyan-800 border-cyan-700/40 bg-cyan-600/12 dark:text-cyan-400 dark:border-cyan-500/40 dark:bg-cyan-500/10",
  Guard:
    "text-rose-800 border-rose-700/40 bg-rose-600/12 dark:text-rose-400 dark:border-rose-500/40 dark:bg-rose-500/10",
  Defender:
    "text-amber-800 border-amber-700/40 bg-amber-600/12 dark:text-amber-400 dark:border-amber-500/40 dark:bg-amber-500/10",
  Sniper:
    "text-emerald-800 border-emerald-700/40 bg-emerald-600/12 dark:text-emerald-400 dark:border-emerald-500/40 dark:bg-emerald-500/10",
  Caster:
    "text-violet-800 border-violet-700/40 bg-violet-600/12 dark:text-violet-400 dark:border-violet-500/40 dark:bg-violet-500/10",
  Medic:
    "text-teal-800 border-teal-700/40 bg-teal-600/12 dark:text-teal-400 dark:border-teal-500/40 dark:bg-teal-500/10",
  Supporter:
    "text-indigo-800 border-indigo-700/40 bg-indigo-600/12 dark:text-indigo-400 dark:border-indigo-500/40 dark:bg-indigo-500/10",
  Specialist:
    "text-orange-800 border-orange-700/40 bg-orange-600/12 dark:text-orange-400 dark:border-orange-500/40 dark:bg-orange-500/10",
};

const RARITY_ACCENT: Record<number, string> = {
  6: "text-orange-700 dark:text-orange-500",
  5: "text-amber-600 dark:text-yellow-300",
  4: "text-violet-700 dark:text-violet-400",
  3: "text-sky-700 dark:text-sky-400",
  2: "text-lime-700 dark:text-lime-400",
  1: "text-slate-600 dark:text-zinc-400",
};

const CLASS_ICON_SLUGS: Record<string, string> = {
  Vanguard: "vanguard",
  Guard: "guard",
  Defender: "defender",
  Sniper: "sniper",
  Caster: "caster",
  Medic: "medic",
  Supporter: "supporter",
  Specialist: "specialist",
};

export function OperatorClassIcon({
  operatorClass,
  className = "h-3.5 w-3.5",
}: {
  operatorClass: string;
  className?: string;
}) {
  const slug = CLASS_ICON_SLUGS[operatorClass];
  if (!slug) return null;

  const iconUrl = `/uploads/icons/class_${slug}.png`;

  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{
        WebkitMaskImage: `url("${iconUrl}")`,
        maskImage: `url("${iconUrl}")`,
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
      }}
    />
  );
}

export function OperatorPortraitBadge({
  operator,
  size = "md",
}: {
  operator: Pick<PublicOperatorCard, "name" | "operatorClass" | "rarity"> & {
    imageUrl?: string | null;
  };
  size?: "sm" | "md" | "lg";
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = operator.name
    .split(/[\s'"]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || "")
    .join("");

  const colorClass =
    CLASS_COLORS[operator.operatorClass] ||
    "text-emerald-400 border-emerald-500/40 bg-emerald-500/10";

  const dims =
    size === "sm"
      ? "h-8 w-8 text-[11px]"
      : size === "lg"
        ? "h-16 w-16 text-xl"
        : "h-11 w-11 text-sm";

  const resolvedUrl = resolveAssetUrl(operator.imageUrl);
  const hasValidImage =
    Boolean(resolvedUrl) &&
    (/^\/uploads\//i.test(resolvedUrl || "") ||
      /^https?:\/\//i.test(resolvedUrl || "")) &&
    !imgFailed;

  if (hasValidImage) {
    return (
      <div
        className={`shrink-0 border overflow-hidden bg-[var(--background)] ${colorClass} ${dims}`}
      >
        <img
          src={resolvedUrl!}
          alt={operator.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`shrink-0 border flex flex-col items-center justify-center font-bold tracking-wider select-none ${colorClass} ${dims}`}
    >
      <span>{initials}</span>
      {size !== "sm" && (
        <span className="text-[8px] uppercase opacity-80 leading-none mt-0.5">
          {operator.operatorClass.slice(0, 3)}
        </span>
      )}
    </div>
  );
}

export function RarityStars({ rarity }: { rarity: number }) {
  const color = RARITY_ACCENT[rarity] || "text-[var(--muted-foreground)]";
  return (
    <span
      className={`text-[11px] tracking-widest ${color}`}
      aria-label={`${rarity} star`}
    >
      {"★".repeat(Math.max(1, Math.min(6, rarity)))}
    </span>
  );
}

export function ClassBadge({
  operatorClass,
  iconOnly = false,
}: {
  operatorClass: string;
  iconOnly?: boolean;
}) {
  const color =
    CLASS_COLORS[operatorClass] ||
    "text-[var(--foreground)] border-[var(--border)] bg-[var(--secondary)]";

  if (iconOnly) {
    return (
      <span
        title={operatorClass}
        aria-label={operatorClass}
        className={`inline-flex items-center justify-center h-5 w-5 shrink-0 border ${color}`}
      >
        <OperatorClassIcon operatorClass={operatorClass} className="h-3.5 w-3.5" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] uppercase tracking-wider border ${color}`}
    >
      <OperatorClassIcon operatorClass={operatorClass} className="h-3 w-3" />
      <span>{operatorClass}</span>
    </span>
  );
}
