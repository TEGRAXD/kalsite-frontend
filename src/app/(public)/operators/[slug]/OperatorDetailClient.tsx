"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Palette,
  Pencil,
  Save,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/Button";
import { ClassBadge } from "@/components/OperatorCard";
import { api, getErrorMessage } from "@/lib/api";
import { OPERATOR_CLASSES, resolveAssetUrl } from "@/lib/constants";
import { formatOperatorName, type Operator } from "@/lib/types";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";

interface ArtOption {
  id: string;
  shortLabel: string;
  title: string;
  subtitle: string | null;
  illustrator: string | null;
  imageUrl: string;
  fallbackImageUrl: string;
  avatarUrl: string;
  isSkin: boolean;
  isDynamic: boolean;
}

/**
 * Route local `/uploads/...` splash PNGs through Next.js Image Optimization so
 * Sharp converts 5-10 MB PNGs to cached ~250-500 KB WebP/AVIF on demand.
 */
function toOptimizedArtUrl(rawUrl: string, width = 1200): string {
  if (rawUrl.startsWith("/uploads/")) {
    return `/_next/image?url=${encodeURIComponent(rawUrl)}&w=${width}&q=90`;
  }
  return resolveAssetUrl(rawUrl) ?? rawUrl;
}

interface AccentTheme {
  color: string;
  softBg: string;
  border: string;
  glow: string;
}

/**
 * Per-artwork framing presets for the hero poster stage.
 * - `scale`: zoom multiplier (1 = full uncropped PNG canvas)
 * - `offsetY`: vertical shift (positive moves art DOWN to reveal more head/top, negative moves UP)
 * - `origin`: CSS transform-origin (e.g. "50% 14%" anchors scaling near the character's head)
 */
const ART_FRAMING = {
  e1: {
    scale: 1.15,
    offsetY: "10%",
    origin: "50% 14%",
  },
  e2: {
    scale: 1.24,
    offsetY: "2%",
    origin: "50% 30%",
  },
  skin: {
    scale: 1.22,
    offsetY: "3%",
    origin: "50% 26%",
  },
  fit: {
    scale: 1,
    offsetY: "0%",
    origin: "50% 50%",
  },
} as const;

const RARITY_FALLBACK_ACCENT: Record<number, AccentTheme> = {
  6: {
    color: "#f59e0b",
    softBg: "rgba(245, 158, 11, 0.14)",
    border: "rgba(245, 158, 11, 0.48)",
    glow: "rgba(245, 158, 11, 0.2)",
  },
  5: {
    color: "#fbbf24",
    softBg: "rgba(251, 191, 36, 0.14)",
    border: "rgba(251, 191, 36, 0.45)",
    glow: "rgba(251, 191, 36, 0.2)",
  },
  4: {
    color: "#a78bfa",
    softBg: "rgba(167, 139, 250, 0.14)",
    border: "rgba(167, 139, 250, 0.48)",
    glow: "rgba(167, 139, 250, 0.2)",
  },
  3: {
    color: "#38bdf8",
    softBg: "rgba(56, 189, 248, 0.14)",
    border: "rgba(56, 189, 248, 0.48)",
    glow: "rgba(56, 189, 248, 0.2)",
  },
  2: {
    color: "#34d399",
    softBg: "rgba(52, 211, 153, 0.14)",
    border: "rgba(52, 211, 153, 0.45)",
    glow: "rgba(52, 211, 153, 0.2)",
  },
  1: {
    color: "#94a3b8",
    softBg: "rgba(148, 163, 184, 0.14)",
    border: "rgba(148, 163, 184, 0.42)",
    glow: "rgba(148, 163, 184, 0.18)",
  },
};

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) {
    return [0, 0, l];
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) {
    h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  } else if (max === gn) {
    h = ((bn - rn) / d + 2) / 6;
  } else {
    h = ((rn - gn) / d + 4) / 6;
  }

  return [h * 360, s, l];
}

function extractPaletteFromImage(img: HTMLImageElement): AccentTheme | null {
  try {
    const size = 96;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    // 36 fine hue bins (10 deg each) so bright accents don't blend into dull coats/skin
    const bins = Array.from({ length: 36 }, () => ({
      count: 0,
      vibranceSum: 0,
      rSum: 0,
      gSum: 0,
      bSum: 0,
      colorWeightSum: 0,
    }));

    let fallbackWeight = 0;
    let fallbackR = 0;
    let fallbackG = 0;
    let fallbackB = 0;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3]!;
      if (a < 180) continue;

      const r = data[i]!;
      const g = data[i + 1]!;
      const b = data[i + 2]!;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const chroma = (maxC - minC) / 255;
      const [h, s, l] = rgbToHsl(r, g, b);

      if (l < 0.14 || l > 0.93) continue;

      // Keep a soft fallback average for genuinely monochrome operators
      const midW = 1 - Math.abs(l - 0.55) * 1.1;
      if (midW > 0.1) {
        fallbackWeight += midW;
        fallbackR += r * midW;
        fallbackG += g * midW;
        fallbackB += b * midW;
      }

      // Skip muted grays / near-neutral tones for theme-accent extraction
      if (s < 0.24 || chroma < 0.16) continue;

      // Favor bright, luminous, vivid theme colors over dark muddy tones
      const lightnessFactor =
        l >= 0.32 && l <= 0.78
          ? 0.6 + 0.4 * ((l - 0.32) / 0.46)
          : l > 0.78
            ? 0.55
            : 0.25;

      // Down-weight dull brown/skin tones (14°–48° with lower saturation/lightness)
      // so a small bright blue/emerald/crimson theme accent easily wins over a brown coat
      const isMutedEarthOrSkin =
        h >= 14 && h <= 48 && (s < 0.62 || l < 0.46 || chroma < 0.42);
      const earthPenalty = isMutedEarthOrSkin ? 0.22 : 1;

      const vibrance =
        Math.pow(chroma, 2.4) *
        Math.pow(s, 2.0) *
        lightnessFactor *
        earthPenalty;

      const binIndex = Math.floor(h / 10) % 36;
      const bin = bins[binIndex]!;
      bin.count += 1;
      bin.vibranceSum += vibrance;

      // Weight the bin's representative RGB toward its brightest, purest pixels
      const pureW = chroma * chroma * (0.4 + l);
      bin.colorWeightSum += pureW;
      bin.rSum += r * pureW;
      bin.gSum += g * pureW;
      bin.bSum += b * pureW;
    }

    // Score each hue bin by (average vibrance) * (sub-linear pixel coverage)
    // so a small bright theme accent beats a huge muted brown/gray background
    const MIN_PIXELS = 6;
    let bestBin: (typeof bins)[number] | null = null;
    let bestScore = 0;

    for (const bin of bins) {
      if (bin.count < MIN_PIXELS || bin.colorWeightSum <= 0) continue;
      const avgVibrance = bin.vibranceSum / bin.count;
      const score = avgVibrance * Math.pow(bin.count, 0.35);
      if (score > bestScore) {
        bestScore = score;
        bestBin = bin;
      }
    }

    let finalR: number;
    let finalG: number;
    let finalB: number;
    let isVibrant = false;

    if (bestBin && bestScore > 0.05) {
      finalR = bestBin.rSum / bestBin.colorWeightSum;
      finalG = bestBin.gSum / bestBin.colorWeightSum;
      finalB = bestBin.bSum / bestBin.colorWeightSum;
      isVibrant = true;
    } else if (fallbackWeight > 0) {
      finalR = fallbackR / fallbackWeight;
      finalG = fallbackG / fallbackWeight;
      finalB = fallbackB / fallbackWeight;
    } else {
      return null;
    }

    const [h, s, l] = rgbToHsl(finalR, finalG, finalB);
    const hue = Math.round(h);
    const sat = isVibrant
      ? Math.round(Math.max(58, Math.min(92, s * 100 + 8)))
      : Math.round(Math.max(16, Math.min(30, s * 100 + 8)));
    const light = isVibrant
      ? Math.round(Math.max(54, Math.min(68, l * 100 + 4)))
      : Math.round(Math.max(58, Math.min(70, l * 100 + 8)));

    return {
      color: `hsl(${hue}, ${sat}%, ${light}%)`,
      softBg: `hsla(${hue}, ${sat}%, ${light}%, 0.15)`,
      border: `hsla(${hue}, ${sat}%, ${light}%, 0.5)`,
      glow: `hsla(${hue}, ${sat}%, ${light}%, 0.24)`,
    };
  } catch {
    return null;
  }
}

function SharpStar({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <polygon points="12,1 14.6,8.7 23,9.2 16.4,14.2 18.8,22.5 12,17.6 5.2,22.5 7.6,14.2 1,9.2 9.4,8.7" />
    </svg>
  );
}

export function OperatorDetailClient({
  initialOperator,
}: {
  initialOperator: Operator;
}) {
  const router = useRouter();
  const { user } = useAuthStore();
  const { pushToast } = useUiStore();

  const isAdmin =
    user?.roleId === "administrator" ||
    user?.roleId === "super-administrator";

  const [op, setOp] = useState<Operator>(initialOperator);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [artLoaded, setArtLoaded] = useState(false);
  const [artFallbackStage, setArtFallbackStage] = useState<0 | 1 | 2>(0);
  const [artFraming, setArtFraming] = useState<"focus" | "fit">("focus");
  const [paletteAccent, setPaletteAccent] = useState<AccentTheme | null>(null);

  // Build ordered artwork options: E1 / E2 (default lead if present) / Skins
  const artOptions = useMemo<ArtOption[]>(() => {
    const list: ArtOption[] = [];
    const baseAvatar = resolveAssetUrl(op.imageUrl) ?? op.imageUrl;

    if (op.e1ImageUrl) {
      list.push({
        id: "e1",
        shortLabel: "E1",
        title: "Default (Elite 1)",
        subtitle: "STANDARD ATTIRE",
        illustrator: op.illustrator ?? null,
        imageUrl: toOptimizedArtUrl(op.e1ImageUrl, 1200),
        fallbackImageUrl: resolveAssetUrl(op.e1ImageUrl) ?? op.e1ImageUrl,
        avatarUrl: baseAvatar,
        isSkin: false,
        isDynamic: false,
      });
    }

    if (op.e2ImageUrl) {
      const e2AvatarRaw = op.e2ImageUrl.startsWith("/uploads/art/")
        ? op.e2ImageUrl.replace("/uploads/art/", "/uploads/operators/")
        : op.imageUrl;
      list.push({
        id: "e2",
        shortLabel: "E2",
        title: "Elite 2",
        subtitle: "PROMOTION ARTWORK",
        illustrator: op.illustrator ?? null,
        imageUrl: toOptimizedArtUrl(op.e2ImageUrl, 1200),
        fallbackImageUrl: resolveAssetUrl(op.e2ImageUrl) ?? op.e2ImageUrl,
        avatarUrl: resolveAssetUrl(e2AvatarRaw) ?? baseAvatar,
        isSkin: false,
        isDynamic: false,
      });
    }

    for (const skin of op.skins ?? []) {
      list.push({
        id: skin.id,
        shortLabel: skin.name,
        title: skin.name,
        subtitle: skin.brand || "OUTFIT",
        illustrator: skin.illustrator ?? op.illustrator ?? null,
        imageUrl: toOptimizedArtUrl(skin.imageUrl, 1200),
        fallbackImageUrl: resolveAssetUrl(skin.imageUrl) ?? skin.imageUrl,
        avatarUrl: resolveAssetUrl(skin.avatarUrl) ?? baseAvatar,
        isSkin: true,
        isDynamic: skin.isDynamic,
      });
    }

    if (list.length === 0) {
      list.push({
        id: "avatar",
        shortLabel: "AVATAR",
        title: "Portrait",
        subtitle: "DEFAULT",
        illustrator: op.illustrator ?? null,
        imageUrl: baseAvatar,
        fallbackImageUrl: baseAvatar,
        avatarUrl: baseAvatar,
        isSkin: false,
        isDynamic: false,
      });
    }

    return list;
  }, [op]);

  const defaultArtId = useMemo(() => {
    // Default E1

    // const e2 = artOptions.find((a) => a.id === "e2");
    // return e2 ? e2.id : artOptions[0]?.id ?? "e1";
    const e1 = artOptions.find((a) => a.id === "e1");
    return e1 ? e1.id : artOptions[0]?.id;
  }, [artOptions]);

  const [selectedArtId, setSelectedArtId] = useState<string>(defaultArtId);

  useEffect(() => {
    setSelectedArtId(defaultArtId);
    setPaletteAccent(null);
  }, [op.id, defaultArtId]);

  const activeArtIndex = Math.max(
    0,
    artOptions.findIndex((a) => a.id === selectedArtId),
  );
  const activeArt = artOptions[activeArtIndex] ?? artOptions[0]!;

  useEffect(() => {
    setArtLoaded(false);
    setArtFallbackStage(0);
  }, [activeArt?.imageUrl]);

  const displayedArtSrc =
    artFallbackStage === 0
      ? activeArt.imageUrl
      : artFallbackStage === 1
        ? activeArt.fallbackImageUrl
        : activeArt.avatarUrl;

  function preloadArt(url: string) {
    if (typeof window === "undefined") return;
    const img = new window.Image();
    img.src = url;
  }

  useEffect(() => {
    if (!lightboxOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight" && artOptions.length > 1) {
        const next = artOptions[(activeArtIndex + 1) % artOptions.length]!;
        setSelectedArtId(next.id);
      }
      if (e.key === "ArrowLeft" && artOptions.length > 1) {
        const prev =
          artOptions[
          (activeArtIndex - 1 + artOptions.length) % artOptions.length
          ]!;
        setSelectedArtId(prev.id);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, activeArtIndex, artOptions]);

  // Admin editor form state
  const [name, setName] = useState(op.name);
  const [latinName, setLatinName] = useState(op.latinName ?? "");
  const [cnName, setCnName] = useState(op.cnName);
  const [slug, setSlug] = useState(op.slug);
  const [rarity, setRarity] = useState(op.rarity);
  const [operatorClass, setOperatorClass] = useState(op.operatorClass);
  const [branch, setBranch] = useState(op.branch);
  const [faction, setFaction] = useState(op.faction ?? "");
  const [gender, setGender] = useState(op.gender ?? "");
  const [race, setRace] = useState(op.race ?? "");
  const [releaseOrder, setReleaseOrder] = useState(
    op.releaseOrder !== null && op.releaseOrder !== undefined
      ? String(op.releaseOrder)
      : "",
  );
  const [isEnabled, setIsEnabled] = useState(op.isEnabled !== false);
  const [sourceImageUrl, setSourceImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  function openEditor() {
    setName(op.name);
    setLatinName(op.latinName ?? "");
    setCnName(op.cnName);
    setSlug(op.slug);
    setRarity(op.rarity);
    setOperatorClass(op.operatorClass);
    setBranch(op.branch);
    setFaction(op.faction ?? "");
    setGender(op.gender ?? "");
    setRace(op.race ?? "");
    setReleaseOrder(
      op.releaseOrder !== null && op.releaseOrder !== undefined
        ? String(op.releaseOrder)
        : "",
    );
    setIsEnabled(op.isEnabled !== false);
    setSourceImageUrl("");
    setImageFile(null);
    setFormError(null);
    setEditing(true);
  }

  async function handleQuickStatusChange(nextEnabled: boolean) {
    if (nextEnabled === (op.isEnabled !== false)) return;
    setTogglingStatus(true);
    try {
      const res = await api.patch(`/operators/${encodeURIComponent(op.id)}`, {
        isEnabled: nextEnabled,
      });
      const updated = res.data?.data as Operator;
      if (updated) {
        setOp(updated);
        setIsEnabled(updated.isEnabled !== false);
      }
      pushToast({
        tone: "success",
        title: nextEnabled ? "Operator enabled" : "Operator disabled",
        description: nextEnabled
          ? `${op.name} is now visible to all users and eligible in matches.`
          : `${op.name} is now hidden from normal users and excluded from matches.`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Failed to update status",
        description: getErrorMessage(err),
      });
    } finally {
      setTogglingStatus(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !cnName.trim() || !branch.trim()) {
      setFormError("Name, CN Name, and Branch are required.");
      return;
    }

    setSaving(true);
    try {
      let res;
      if (imageFile) {
        const formData = new FormData();
        formData.append("name", name.trim());
        formData.append("latinName", latinName.trim());
        formData.append("cnName", cnName.trim());
        if (slug.trim()) formData.append("slug", slug.trim());
        formData.append("rarity", String(rarity));
        formData.append("operatorClass", operatorClass);
        formData.append("branch", branch.trim());
        formData.append("faction", faction.trim());
        formData.append("gender", gender.trim());
        formData.append("race", race.trim());
        formData.append("releaseOrder", releaseOrder.trim());
        formData.append("isEnabled", String(isEnabled));
        formData.append("image", imageFile);

        res = await api.patch(
          `/operators/${encodeURIComponent(op.id)}`,
          formData,
          { headers: { "Content-Type": "multipart/form-data" } },
        );
      } else {
        res = await api.patch(`/operators/${encodeURIComponent(op.id)}`, {
          name: name.trim(),
          latinName: latinName.trim() || null,
          cnName: cnName.trim(),
          slug: slug.trim() || undefined,
          rarity,
          operatorClass,
          branch: branch.trim(),
          faction: faction.trim() || null,
          gender: gender.trim() || null,
          race: race.trim() || null,
          releaseOrder: releaseOrder.trim() === "" ? null : Number(releaseOrder),
          isEnabled,
          sourceImageUrl: sourceImageUrl.trim() || undefined,
        });
      }

      const updated = res.data?.data as Operator;
      if (updated) {
        const slugChanged = updated.slug !== op.slug;
        setOp(updated);
        setEditing(false);
        pushToast({
          tone: "success",
          title: "Operator updated",
          description: `${formatOperatorName(updated)} changes saved.`,
        });
        if (slugChanged) {
          router.replace(`/operators/${updated.slug}`);
        } else {
          router.refresh();
        }
      }
    } catch (err) {
      const msg = getErrorMessage(err, "Failed to update operator");
      setFormError(msg);
      pushToast({
        tone: "error",
        title: "Update failed",
        description: msg,
      });
    } finally {
      setSaving(false);
    }
  }

  const isDisabled = op.isEnabled === false;
  const fallbackAccent =
    RARITY_FALLBACK_ACCENT[op.rarity] ?? RARITY_FALLBACK_ACCENT[6]!;
  const accent = paletteAccent ?? fallbackAccent;
  const skinCount = op.skins?.length ?? 0;
  const watermarkText = (op.latinName || op.name).toUpperCase();
  const factionLogo = resolveAssetUrl(op.factionLogoUrl);
  const classIcon = resolveAssetUrl(op.classIconUrl);
  const branchIcon = resolveAssetUrl(op.branchIconUrl);
  const baseAvatar = resolveAssetUrl(op.imageUrl) ?? "";

  const activeArtFraming =
    artFraming === "fit"
      ? ART_FRAMING.fit
      : activeArt.isSkin
        ? ART_FRAMING.skin
        : activeArt.id === "e1"
          ? ART_FRAMING.e1
          : ART_FRAMING.e2;

  const infectionBadgeClass =
    op.infectionStatus === "Infected"
      ? "border-amber-500/45 bg-amber-500/10 text-amber-400"
      : op.infectionStatus === "Non-Infected"
        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
        : "border-[var(--border)] bg-[var(--secondary)] text-[var(--muted-foreground)]";

  return (
    <div className="max-w-7xl mx-auto w-full px-3 sm:px-5 py-4 sm:py-6 space-y-5">
      {/* TOP BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <Link
          href="/operators"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          OPERATORS
        </Link>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Operator visibility status"
              value={isDisabled ? "disabled" : "enabled"}
              disabled={togglingStatus || saving}
              onChange={(e) =>
                void handleQuickStatusChange(e.target.value === "enabled")
              }
              className="h-8 px-2.5 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)] disabled:opacity-50"
            >
              <option value="enabled">Status: Enabled</option>
              <option value="disabled">Status: Disabled</option>
            </select>

            {editing ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditing(false)}
                disabled={saving}
              >
                <X className="h-3.5 w-3.5" />
                CANCEL
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={openEditor}>
                <Pencil className="h-3.5 w-3.5" />
                EDIT
              </Button>
            )}
          </div>
        )}
      </div>

      {/* MAIN EDITORIAL POSTER SHOWCASE */}
      <article
        className={`relative border border-[var(--border)] bg-[var(--card)] overflow-hidden ${isDisabled ? "border-dashed opacity-75" : ""
          }`}
      >
        <div className="grid lg:grid-cols-12">
          {/* LEFT: FULL-BLEED FIXED-HEIGHT ARTWORK POSTER (ZERO LAYOUT SHIFT) */}
          <div className="lg:col-span-8 relative h-[500px] sm:h-[620px] lg:h-[700px] overflow-hidden bg-[var(--background)] border-b lg:border-b-0 lg:border-r border-[var(--border)]">
            {/* TECHNICAL BLUEPRINT GRID + RADIAL LIGHTING */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 select-none"
            >
              {/* Fine architectural grid */}
              <div
                className="absolute inset-0 opacity-[0.07] dark:opacity-[0.1]"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
                  backgroundSize: "40px 40px",
                }}
              />
              {/* Soft operator-palette ambient glow behind artwork */}
              <div
                className="absolute inset-0 transition-all duration-500"
                style={{
                  background: `radial-gradient(circle at 54% 46%, ${accent.glow}, transparent 62%)`,
                }}
              />
              {/* Subtle top-right registration crosshairs */}
              <div className="absolute top-5 right-5 h-3 w-3 border-t border-r border-[var(--border)] opacity-60" />
              {/* Ghosted faction emblem in upper-right */}
              {factionLogo && (
                <img
                  src={factionLogo}
                  alt=""
                  className="absolute right-4 top-12 h-44 w-44 sm:h-56 sm:w-56 object-contain opacity-[0.05] dark:opacity-[0.07] invert dark:invert-0"
                />
              )}
            </div>

            {/* LEFT VERTICAL TYPOGRAPHIC SPINE (KAL'SITE EDITORIAL MOTIF) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-9 sm:w-11 border-r border-[var(--border)]/70 bg-[var(--card)]/75 backdrop-blur-[2px] flex flex-col items-center justify-between py-4 select-none overflow-hidden"
            >
              <span
                className="w-1.5 h-8 shrink-0 transition-colors duration-500"
                style={{ backgroundColor: accent.color }}
              />
              <span
                className="text-[11px] sm:text-xs font-black uppercase tracking-[0.28em] text-[var(--foreground)]/35 whitespace-nowrap"
                style={{
                  writingMode: "vertical-rl",
                  transform: "rotate(180deg)",
                }}
              >
                {watermarkText}
              </span>
              <span
                className="text-[9px] font-mono uppercase tracking-widest text-[var(--muted-foreground)] shrink-0"
                style={{
                  writingMode: "vertical-rl",
                  transform: "rotate(180deg)",
                }}
              >
                {op.operatorClass}
              </span>
            </div>

            {/* ABSOLUTE FIXED-FRAME ARTWORK CANVAS - NEVER SHIFTS HEIGHT */}
            <div
              className={`absolute top-0 bottom-0 right-0 left-9 sm:left-11 overflow-hidden flex items-center justify-center ${isDisabled ? "grayscale" : ""
                }`}
            >
              {!artLoaded && artFallbackStage < 2 && (
                <div className="absolute inset-0 z-10 flex items-center justify-center">
                  <span className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest border border-[var(--border)] bg-[var(--card)]/90 text-[var(--muted-foreground)]">
                    Loading artwork...
                  </span>
                </div>
              )}
              <img
                key={displayedArtSrc}
                src={displayedArtSrc}
                crossOrigin="anonymous"
                alt={`${op.name} - ${activeArt.title}`}
                onLoad={(e) => {
                  setArtLoaded(true);
                  const extracted = extractPaletteFromImage(e.currentTarget);
                  if (extracted) {
                    setPaletteAccent(extracted);
                  }
                }}
                onError={() => {
                  if (
                    artFallbackStage === 0 &&
                    activeArt.fallbackImageUrl !== activeArt.imageUrl
                  ) {
                    setArtFallbackStage(1);
                  } else {
                    setArtFallbackStage(2);
                    setArtLoaded(true);
                  }
                }}
                style={{
                  transformOrigin: activeArtFraming.origin,
                  transform: `translateY(${activeArtFraming.offsetY}) scale(${activeArtFraming.scale})`,
                }}
                className={`absolute inset-0 h-full w-full object-contain select-none drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)] transition-all duration-300 ${artFraming === "fit" ? "p-3 sm:p-5" : ""
                  } ${artLoaded ? "opacity-100" : "opacity-0"}`}
              />
            </div>

            {/* TOP-RIGHT STAGE CONTROLS */}
            <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 flex items-center gap-1.5">
              {artOptions.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const prev =
                        artOptions[
                        (activeArtIndex - 1 + artOptions.length) %
                        artOptions.length
                        ]!;
                      setSelectedArtId(prev.id);
                    }}
                    className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border)] bg-[var(--card)]/90 backdrop-blur-sm hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors"
                    aria-label="Previous artwork"
                    title="Previous artwork"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next =
                        artOptions[(activeArtIndex + 1) % artOptions.length]!;
                      setSelectedArtId(next.id);
                    }}
                    className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border)] bg-[var(--card)]/90 backdrop-blur-sm hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors"
                    aria-label="Next artwork"
                    title="Next artwork"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() =>
                  setArtFraming((prev) => (prev === "focus" ? "fit" : "focus"))
                }
                className="h-8 px-2.5 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider border border-[var(--border)] bg-[var(--card)]/90 backdrop-blur-sm hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors"
                title={
                  artFraming === "focus"
                    ? "Show full uncropped canvas"
                    : "Zoom in on operator"
                }
              >
                {artFraming === "focus" ? (
                  <>
                    <ZoomOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">FIT</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">ZOOM</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="h-8 px-2.5 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider border border-[var(--border)] bg-[var(--card)]/90 backdrop-blur-sm hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors"
                title="Open fullscreen lightbox"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">FULL</span>
              </button>
            </div>

            {/* BOTTOM-LEFT EDITORIAL NAMEPLATE OVER SOFT VIGNETTE */}
            <div className="pointer-events-none absolute right-0 bottom-0 left-9 sm:left-11 z-20 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/75 to-transparent pt-16 pb-4 px-4 sm:px-6">
              <div
                className="pointer-events-auto border-l-[3px] pl-3.5 space-y-1.5 max-w-xl"
                style={{ borderColor: accent.color }}
              >
                {/* Rarity + Status micro-row */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="inline-flex items-center gap-[3px] transition-colors duration-500"
                    style={{ color: accent.color }}
                    aria-label={`${op.rarity} star rarity`}
                  >
                    {Array.from({ length: op.rarity }).map((_, idx) => (
                      <SharpStar key={idx} className="h-3.5 w-3.5" />
                    ))}
                  </span>
                  <span
                    className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border transition-colors duration-500"
                    style={{
                      borderColor: accent.border,
                      backgroundColor: accent.softBg,
                      color: accent.color,
                    }}
                  >
                    {activeArt.subtitle || "ARTWORK"}
                  </span>
                  {activeArt.isDynamic && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-[var(--primary)]/50 bg-[var(--primary)]/15 text-[var(--primary)]">
                      <Sparkles className="h-2.5 w-2.5" />
                      L2D
                    </span>
                  )}
                  {isDisabled && (
                    <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-zinc-500/50 bg-zinc-500/15 text-zinc-400">
                      DISABLED
                    </span>
                  )}
                </div>

                {/* Primary Operator Title + CN Name */}
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-none">
                    {formatOperatorName(op)}
                  </h1>
                  <span className="text-xs sm:text-sm text-[var(--muted-foreground)] tracking-widest">
                    {op.cnName}
                  </span>
                </div>

                {/* Active Outfit Title + Illustrator */}
                <div className="flex items-center gap-3 flex-wrap text-[11px] text-[var(--muted-foreground)]">
                  <span className="font-semibold text-[var(--foreground)]/90">
                    {activeArt.title}
                  </span>
                  {activeArt.illustrator && (
                    <span className="inline-flex items-center gap-1">
                      <Palette className="h-3 w-3 shrink-0" />
                      {activeArt.illustrator}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: TACTICAL ICON MATRIX + SQUARE SKIN PICKER + TABS */}
          <div className="lg:col-span-4 lg:h-[700px] flex flex-col bg-[var(--card)]">
            {/* 1. ICON-FORWARD CLASS / BRANCH / FACTION MATRIX */}
            <div className="grid grid-cols-3 divide-x divide-[var(--border)] border-b border-[var(--border)] bg-[var(--background)]/60 shrink-0">
              {/* CLASS ICON */}
              <div className="p-3 flex flex-col items-center justify-center text-center gap-1.5">
                {classIcon ? (
                  <div
                    className="h-10 w-10 border border-[var(--border)] bg-zinc-900 dark:bg-zinc-950 p-1.5 flex items-center justify-center"
                    title={op.operatorClass}
                  >
                    <img
                      src={classIcon}
                      alt={op.operatorClass}
                      className="h-full w-full object-contain"
                    />
                  </div>
                ) : (
                  <ClassBadge operatorClass={op.operatorClass} />
                )}
                <span className="text-[10px] font-bold uppercase tracking-wider truncate max-w-full">
                  {op.operatorClass}
                </span>
              </div>

              {/* BRANCH ICON */}
              <div className="p-3 flex flex-col items-center justify-center text-center gap-1.5">
                {branchIcon ? (
                  <div
                    className="h-10 w-10 border border-[var(--border)] bg-zinc-900 dark:bg-zinc-950 p-1.5 flex items-center justify-center"
                    title={op.branch}
                  >
                    <img
                      src={branchIcon}
                      alt={op.branch}
                      className="h-full w-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="h-10 w-10 border border-[var(--border)] bg-[var(--secondary)] flex items-center justify-center text-[10px] font-bold text-[var(--muted-foreground)]">
                    -
                  </div>
                )}
                <span className="text-[10px] font-bold tracking-wide truncate max-w-full">
                  {op.branch}
                </span>
              </div>

              {/* FACTION EMBLEM */}
              <div className="p-3 flex flex-col items-center justify-center text-center gap-1.5">
                {factionLogo ? (
                  <div
                    className="h-10 w-10 border border-[var(--border)] bg-[var(--card)] p-1 flex items-center justify-center"
                    title={op.faction || undefined}
                  >
                    <img
                      src={factionLogo}
                      alt={op.faction || "Faction"}
                      className="h-full w-full object-contain invert dark:invert-0"
                    />
                  </div>
                ) : (
                  <div className="h-10 w-10 border border-[var(--border)] bg-[var(--secondary)] flex items-center justify-center text-[10px] font-bold text-[var(--muted-foreground)]">
                    -
                  </div>
                )}
                <span className="text-[10px] font-bold tracking-wide truncate max-w-full">
                  {op.faction || "-"}
                </span>
              </div>
            </div>

            {/* 2. COMBAT TELEMETRY STRIP + TAGS */}
            <div className="border-b border-[var(--border)] shrink-0">
              <div className="grid grid-cols-3 divide-x divide-[var(--border)] text-center">
                <div className="py-2.5 px-1">
                  <span className="block text-[9px] uppercase tracking-widest text-[var(--muted-foreground)]">
                    POSITION
                  </span>
                  <strong className="text-xs font-bold mt-0.5 block truncate">
                    {op.position || "-"}
                  </strong>
                </div>
                <div className="py-2.5 px-1">
                  <span className="block text-[9px] uppercase tracking-widest text-[var(--muted-foreground)]">
                    DP COST
                  </span>
                  <strong className="text-xs font-bold tabular-nums mt-0.5 block">
                    {op.dpCost !== null && op.dpCost !== undefined
                      ? op.dpCost
                      : "-"}
                  </strong>
                </div>
                <div className="py-2.5 px-1">
                  <span className="block text-[9px] uppercase tracking-widest text-[var(--muted-foreground)]">
                    BLOCK
                  </span>
                  <strong className="text-xs font-bold tabular-nums mt-0.5 block">
                    {op.blockCount !== null && op.blockCount !== undefined
                      ? op.blockCount
                      : "-"}
                  </strong>
                </div>
              </div>

              {op.tags && op.tags.length > 0 && (
                <div className="px-3.5 py-2 border-t border-[var(--border)] bg-[var(--background)]/40 flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9px] uppercase tracking-widest text-[var(--muted-foreground)] mr-1">
                    TAGS
                  </span>
                  {op.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-1.5 py-0.5 text-[10px] font-medium border border-[var(--border)] bg-[var(--background)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 3. ARTWORK & SKINS - TRUE 1:1 SQUARE PORTRAITS (NO CROPPING / NO OVERLAP) */}
            <div className="p-3.5 border-b border-[var(--border)] space-y-2 shrink-0">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-[var(--muted-foreground)]">
                <span>ARTWORK &amp; SKINS</span>
                <span className="tabular-nums">
                  {skinCount > 0
                    ? `${skinCount} ${skinCount === 1 ? "SKIN" : "SKINS"}`
                    : "BASE ART"}
                </span>
              </div>

              <div className="flex items-start gap-2 overflow-x-auto pb-1">
                {artOptions.map((item) => {
                  const selected = item.id === activeArt.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedArtId(item.id)}
                      onMouseEnter={() => preloadArt(item.imageUrl)}
                      className={`group shrink-0 w-[84px] border flex flex-col text-left transition-colors overflow-hidden bg-[var(--background)] ${selected
                        ? ""
                        : "border-[var(--border)] hover:border-[var(--primary)]/60"
                        }`}
                      style={
                        selected ? { borderColor: accent.color } : undefined
                      }
                      title={`${item.title}${item.subtitle ? ` · ${item.subtitle}` : ""}`}
                    >
                      {/* STRICT 1:1 SQUARE AVATAR CONTAINER */}
                      <div className="relative h-[82px] w-full bg-[var(--secondary)] overflow-hidden shrink-0">
                        <img
                          src={item.avatarUrl}
                          alt={item.title}
                          onError={(e) => {
                            const el = e.currentTarget as HTMLImageElement;
                            if (el.dataset.fallbackApplied) return;
                            el.dataset.fallbackApplied = "1";
                            el.src = baseAvatar;
                          }}
                          className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-200"
                        />
                        {item.isDynamic && (
                          <span className="absolute top-1 right-1 px-1 py-px text-[8px] font-bold bg-black/85 text-[var(--primary)] border border-[var(--primary)]/50 leading-tight">
                            L2D
                          </span>
                        )}
                      </div>

                      {/* SEPARATE LABEL FOOTER BELOW AVATAR */}
                      <div
                        className="px-1.5 py-1.5 border-t border-[var(--border)] bg-[var(--card)] transition-colors duration-300"
                        style={
                          selected
                            ? {
                              borderTopColor: accent.color,
                              backgroundColor: accent.softBg,
                            }
                            : undefined
                        }
                      >
                        <span className="block text-[10px] font-bold leading-tight truncate">
                          {item.shortLabel}
                        </span>
                        <span className="block text-[8px] uppercase tracking-wider text-[var(--muted-foreground)] leading-tight truncate mt-0.5">
                          {item.isSkin ? item.subtitle || "SKIN" : "BASE"}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. PROFILE (NO TABS, NO REUSED DATA, NO RELEASE ORDER) */}
            <div className="p-3.5 lg:flex-1 lg:min-h-0 lg:overflow-y-auto overscroll-contain space-y-3">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-[var(--muted-foreground)]">
                <span>PROFILE</span>
                {op.infectionStatus && (
                  <span
                    className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border ${infectionBadgeClass}`}
                  >
                    {op.infectionStatus}
                  </span>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { label: "BIRTHPLACE", value: op.birthplace || "-" },
                  { label: "RACE", value: op.race || "-" },
                  { label: "GENDER", value: op.gender || "-" },
                  {
                    label: "HEIGHT",
                    value:
                      op.height !== null && op.height !== undefined
                        ? `${op.height} cm`
                        : "-",
                  },
                  ...(activeArt.isSkin &&
                    op.illustrator &&
                    op.illustrator !== activeArt.illustrator
                    ? [
                      {
                        label: "ORIGINAL ILLUSTRATOR",
                        value: op.illustrator,
                        span: true,
                      },
                    ]
                    : []),
                ].map((row) => (
                  <div
                    key={row.label}
                    className={`border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 ${"span" in row && row.span ? "col-span-2" : ""
                      }`}
                  >
                    <dt className="text-[9px] uppercase tracking-widest text-[var(--muted-foreground)]">
                      {row.label}
                    </dt>
                    <dd className="font-semibold mt-0.5 break-words">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </article>

      {/* FULLSCREEN ARTWORK LIGHTBOX */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-3 text-white text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold truncate">
                {formatOperatorName(op)}
              </span>
              <span className="text-white/40">·</span>
              <span className="text-white/80 truncate">{activeArt.title}</span>
              {activeArt.subtitle && (
                <span className="hidden sm:inline px-2 py-0.5 text-[10px] uppercase border border-white/20 text-white/75">
                  {activeArt.subtitle}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="h-8 w-8 inline-flex items-center justify-center border border-white/20 hover:border-white/50 text-white"
              aria-label="Close fullscreen view"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            className="flex-1 relative flex items-center justify-center p-4 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {artOptions.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const prev =
                    artOptions[
                    (activeArtIndex - 1 + artOptions.length) %
                    artOptions.length
                    ]!;
                  setSelectedArtId(prev.id);
                }}
                aria-label="Previous artwork"
                className="absolute left-3 sm:left-5 z-10 h-10 w-10 inline-flex items-center justify-center border border-white/20 bg-black/60 hover:border-white/60 text-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <img
              src={displayedArtSrc}
              alt={`${op.name} - ${activeArt.title}`}
              className="max-h-full max-w-full object-contain select-none"
            />

            {artOptions.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const next =
                    artOptions[(activeArtIndex + 1) % artOptions.length]!;
                  setSelectedArtId(next.id);
                }}
                aria-label="Next artwork"
                className="absolute right-3 sm:right-5 z-10 h-10 w-10 inline-flex items-center justify-center border border-white/20 bg-black/60 hover:border-white/60 text-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          <div
            className="px-4 py-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-white/70"
            onClick={(e) => e.stopPropagation()}
          >
            <span>
              {activeArt.illustrator ? `Illustrator: ${activeArt.illustrator}` : ""}
            </span>
            <span className="tabular-nums">
              {activeArtIndex + 1} / {artOptions.length}
            </span>
          </div>
        </div>
      )}

      {/* ADMIN INLINE EDITOR */}
      {isAdmin && editing && (
        <form
          onSubmit={handleSave}
          noValidate
          className="border border-[var(--primary)]/50 bg-[var(--card)] p-4 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                EDIT OPERATOR DETAILS
              </h2>
              <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                ID: {op.id}
              </p>
            </div>
          </div>

          {formError && (
            <div className="border border-rose-500/50 bg-rose-500/10 p-3 text-xs text-rose-400">
              {formError}
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                NAME *
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                LATIN NAME (OPTIONAL)
              </span>
              <input
                type="text"
                value={latinName}
                onChange={(e) => setLatinName(e.target.value)}
                maxLength={100}
                placeholder="e.g. Toska"
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                CN NAME *
              </span>
              <input
                type="text"
                value={cnName}
                onChange={(e) => setCnName(e.target.value)}
                maxLength={100}
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                CLASS *
              </span>
              <select
                value={operatorClass}
                onChange={(e) => setOperatorClass(e.target.value)}
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              >
                {OPERATOR_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                BRANCH *
              </span>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                maxLength={60}
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                RARITY *
              </span>
              <select
                value={rarity}
                onChange={(e) => setRarity(Number(e.target.value))}
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              >
                {[6, 5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r}★
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                FACTION (OPTIONAL)
              </span>
              <input
                type="text"
                value={faction}
                onChange={(e) => setFaction(e.target.value)}
                maxLength={80}
                placeholder="e.g. Rhodes Island"
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                GENDER (OPTIONAL)
              </span>
              <input
                type="text"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                maxLength={30}
                placeholder="e.g. Female / Male"
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                RACE (OPTIONAL)
              </span>
              <input
                type="text"
                value={race}
                onChange={(e) => setRace(e.target.value)}
                maxLength={60}
                placeholder="e.g. Feline / Sarkaz"
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                SLUG
              </span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                maxLength={100}
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                STATUS
              </span>
              <select
                value={isEnabled ? "enabled" : "disabled"}
                onChange={(e) => setIsEnabled(e.target.value === "enabled")}
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              >
                <option value="enabled">Enabled (Visible to all)</option>
                <option value="disabled">Disabled (Hidden from users)</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                RELEASE ORDER (OPTIONAL)
              </span>
              <input
                type="number"
                value={releaseOrder}
                onChange={(e) => setReleaseOrder(e.target.value)}
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                REPLACE IMAGE URL (OPTIONAL)
              </span>
              <input
                type="text"
                value={sourceImageUrl}
                onChange={(e) => setSourceImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                OR UPLOAD IMAGE FILE
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                className="w-full h-9 px-2 py-1.5 bg-[var(--input)] border border-[var(--border)] text-xs file:mr-2 file:border-0 file:bg-[var(--secondary)] file:px-2 file:py-0.5 file:text-[10px] file:text-[var(--foreground)]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setEditing(false)}
              disabled={saving}
            >
              CANCEL
            </Button>
            <Button type="submit" size="md" disabled={saving}>
              <Save className="h-3.5 w-3.5" />
              {saving ? "SAVING..." : "SAVE CHANGES"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
