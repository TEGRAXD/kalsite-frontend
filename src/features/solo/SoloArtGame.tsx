"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Flame,
  HelpCircle,
  Infinity as InfinityIcon,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  X,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/Button";
import {
  ClassBadge,
  OperatorPortraitBadge,
  RarityStars,
} from "@/components/OperatorCard";
import { resolveAssetUrl } from "@/lib/constants";
import { searchAndRankOperators } from "@/lib/operator-search";
import { formatOperatorName, type Operator } from "@/lib/types";

export type SoloArtVariant = "zoom-out" | "silhouette";
type GameMode = "daily" | "endless" | "custom";
type ArtFilter = "both" | "e1" | "e2";
type EndlessDifficulty = "easy" | "medium" | "hard";

interface StageSpec {
  zoom: number;
  points: number;
  hintLabel: string;
}

const ALL_RARITIES = [6, 5, 4, 3, 2, 1] as const;

const STAGES_EASY: StageSpec[] = [
  { zoom: 12.5, points: 100, hintLabel: "No hints yet" },
  { zoom: 8.0, points: 80, hintLabel: "Rarity & Class" },
  { zoom: 5.0, points: 60, hintLabel: "Branch & Gender" },
  { zoom: 3.5, points: 40, hintLabel: "Race & Faction" },
  { zoom: 2.5, points: 20, hintLabel: "CN Name" },
];

const STAGES: StageSpec[] = [
  { zoom: 18.0, points: 100, hintLabel: "No hints yet" },
  { zoom: 12.5, points: 80, hintLabel: "Rarity & Class" },
  { zoom: 8.0, points: 60, hintLabel: "Branch & Gender" },
  { zoom: 5.0, points: 40, hintLabel: "Race & Faction" },
  { zoom: 3.0, points: 20, hintLabel: "CN Name" },
];

const STAGES_HARD: StageSpec[] = [
  { zoom: 20.0, points: 100, hintLabel: "No hints yet" },
  { zoom: 14.0, points: 60, hintLabel: "Rarity & Class" },
  { zoom: 9.0, points: 30, hintLabel: "Branch & Gender" },
];

interface DifficultyPreset {
  id: EndlessDifficulty;
  label: string;
  badgeClass: string;
  rarities: number[];
  artFilter: ArtFilter;
  stages: StageSpec[];
  zoomSummary: string;
  silhouetteSummary: string;
}

const DIFFICULTY_PRESETS: Record<EndlessDifficulty, DifficultyPreset> = {
  easy: {
    id: "easy",
    label: "EASY",
    badgeClass: "text-emerald-400 border-emerald-500/40 bg-emerald-500/10",
    rarities: [6],
    artFilter: "both",
    stages: STAGES_EASY,
    zoomSummary: "6★ Operators · 5 attempts · Wider zoom & all hints",
    silhouetteSummary: "6★ Operators · 5 attempts · All hints unlocked",
  },
  medium: {
    id: "medium",
    label: "MEDIUM",
    badgeClass: "text-amber-400 border-amber-500/40 bg-amber-500/10",
    rarities: [6, 5],
    artFilter: "both",
    stages: STAGES,
    zoomSummary: "5★–6★ Operators · 5 attempts · Standard zoom & hints",
    silhouetteSummary: "5★–6★ Operators · 5 attempts · Standard hints",
  },
  hard: {
    id: "hard",
    label: "HARD",
    badgeClass: "text-rose-400 border-rose-500/40 bg-rose-500/10",
    rarities: [6, 5, 4, 3, 2, 1],
    artFilter: "both",
    stages: STAGES_HARD,
    zoomSummary: "All 1★–6★ Operators · 3 attempts · Tighter zoom & 2 hints",
    silhouetteSummary: "All 1★–6★ Operators · 3 attempts · Only 2 hints",
  },
};

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface DailySavedResult {
  date: string;
  won: boolean;
  stage: number;
  points: number;
  guesses: string[];
}

interface EndlessStats {
  score: number;
  bestScore: number;
  streak: number;
  bestStreak: number;
  totalSolved: number;
}

interface RoundScoreSummary {
  basePoints: number;
  streakBonus: number;
  totalEarned: number;
  runScore: number;
  isNewBest: boolean;
}

const EMPTY_STATS: EndlessStats = {
  score: 0,
  bestScore: 0,
  streak: 0,
  bestStreak: 0,
  totalSolved: 0,
};

interface RoundState {
  operator: Operator;
  artTier: "E1" | "E2";
  artUrl: string;
  seed: number;
}

function pickFocalPoint(
  img: HTMLImageElement,
  seed: number,
): { x: number; y: number } {
  const sampleSize = 64;
  const off = document.createElement("canvas");
  off.width = sampleSize;
  off.height = sampleSize;
  const ctx = off.getContext("2d");
  if (!ctx) return { x: 0.5, y: 0.58 };

  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
  } catch {
    return { x: 0.5, y: 0.58 };
  }

  let topY = sampleSize;
  let bottomY = 0;
  let leftX = sampleSize;
  let rightX = 0;
  const allOpaque: Array<{ x: number; y: number }> = [];

  for (let y = 0; y < sampleSize; y++) {
    for (let x = 0; x < sampleSize; x++) {
      const alpha = data[(y * sampleSize + x) * 4 + 3] ?? 0;
      if (alpha > 200) {
        if (y < topY) topY = y;
        if (y > bottomY) bottomY = y;
        if (x < leftX) leftX = x;
        if (x > rightX) rightX = x;
        allOpaque.push({ x, y });
      }
    }
  }

  if (allOpaque.length === 0) {
    return { x: 0.5, y: 0.58 };
  }

  const boxH = Math.max(1, bottomY - topY);
  const boxW = Math.max(1, rightX - leftX);

  const candidates = allOpaque
    .filter(({ x, y }) => {
      const relY = (y - topY) / boxH;
      const relX = (x - leftX) / boxW;
      const inHeadZone = relY < 0.38 && relX > 0.32 && relX < 0.68;
      const inPlayableBand =
        relY >= 0.12 && relY <= 0.88 && relX >= 0.12 && relX <= 0.88;
      return inPlayableBand && !inHeadZone;
    })
    .map(({ x, y }) => ({
      x: (x + 0.5) / sampleSize,
      y: (y + 0.5) / sampleSize,
    }));

  if (candidates.length === 0) {
    const fb = allOpaque[seed % allOpaque.length]!;
    return { x: (fb.x + 0.5) / sampleSize, y: (fb.y + 0.5) / sampleSize };
  }

  return candidates[seed % candidates.length]!;
}

const VARIANT_META: Record<
  SoloArtVariant,
  {
    title: string;
    subtitle: string;
    storagePrefix: string;
    dailySeedPrefix: string;
    shareTitle: string;
    skipLabel: string;
    skipTitle: string;
  }
> = {
  "zoom-out": {
    title: "ZOOM OUT",
    subtitle:
      "Identify the Operator from zoomed-in E1 & E2 full artwork. Fewer zooms = higher score.",
    storagePrefix: "kalsite:zoom-out",
    dailySeedPrefix: "kalsite-zoom-out",
    shareTitle: "Zoom Out",
    skipLabel: "ZOOM OUT",
    skipTitle: "Zoom out and unlock the next hint",
  },
  silhouette: {
    title: "WHO'S THAT OPERATOR?",
    subtitle:
      "Identify the Operator from their E1 & E2 full artwork silhouette. Fewer hints = higher score.",
    storagePrefix: "kalsite:silhouette",
    dailySeedPrefix: "kalsite-silhouette",
    shareTitle: "Who's That Operator?",
    skipLabel: "NEXT HINT",
    skipTitle: "Unlock the next hint",
  },
};

export function SoloArtGame({
  variant,
  operators,
}: {
  variant: SoloArtVariant;
  operators: Operator[];
}) {
  const meta = VARIANT_META[variant];
  const isSilhouette = variant === "silhouette";

  const [mode, setMode] = useState<GameMode>("daily");
  const [difficulty, setDifficulty] = useState<EndlessDifficulty>("medium");
  const [endlessStarted, setEndlessStarted] = useState(false);

  const [artFilter, setArtFilter] = useState<ArtFilter>("both");
  const [selectedRarities, setSelectedRarities] = useState<number[]>([
    6, 5, 4, 3, 2, 1,
  ]);
  const [customStarted, setCustomStarted] = useState(false);

  const [round, setRound] = useState<RoundState | null>(null);
  const [stageIndex, setStageIndex] = useState(0);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const [wrongGuesses, setWrongGuesses] = useState<Operator[]>([]);
  const [previewArtTier, setPreviewArtTier] = useState<"E1" | "E2">("E1");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const focalRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.58 });
  const [imgLoading, setImgLoading] = useState(true);
  const [imgError, setImgError] = useState(false);

  const [query, setQuery] = useState("");
  const [selectedOp, setSelectedOp] = useState<Operator | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputWrapRef = useRef<HTMLDivElement>(null);

  const [endlessStatsByDiff, setEndlessStatsByDiff] = useState<
    Record<EndlessDifficulty, EndlessStats>
  >({
    easy: { ...EMPTY_STATS },
    medium: { ...EMPTY_STATS },
    hard: { ...EMPTY_STATS },
  });
  const [customStats, setCustomStats] = useState<EndlessStats>({
    ...EMPTY_STATS,
  });
  const [lastScoreSummary, setLastScoreSummary] =
    useState<RoundScoreSummary | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const todayKey = useMemo(() => getTodayKey(), []);
  const activeDifficultyPreset = DIFFICULTY_PRESETS[difficulty];
  const activeStages =
    mode === "endless" ? activeDifficultyPreset.stages : STAGES;
  const maxStages = activeStages.length;

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const nextDiffStats: Record<EndlessDifficulty, EndlessStats> = {
        easy: { ...EMPTY_STATS },
        medium: { ...EMPTY_STATS },
        hard: { ...EMPTY_STATS },
      };
      for (const diff of ["easy", "medium", "hard"] as const) {
        const raw = window.localStorage.getItem(
          `${meta.storagePrefix}:endless:${diff}`,
        );
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<EndlessStats>;
          nextDiffStats[diff] = {
            score: parsed.score ?? 0,
            bestScore: parsed.bestScore ?? 0,
            streak: parsed.streak ?? 0,
            bestStreak: parsed.bestStreak ?? 0,
            totalSolved: parsed.totalSolved ?? 0,
          };
        }
      }
      setEndlessStatsByDiff(nextDiffStats);

      const rawCustom =
        window.localStorage.getItem(`${meta.storagePrefix}:custom`) ||
        window.localStorage.getItem(`${meta.storagePrefix}:endless`);
      if (rawCustom) {
        const parsed = JSON.parse(rawCustom) as Partial<EndlessStats>;
        setCustomStats({
          score: parsed.score ?? 0,
          bestScore: parsed.bestScore ?? 0,
          streak: parsed.streak ?? 0,
          bestStreak: parsed.bestStreak ?? 0,
          totalSolved: parsed.totalSolved ?? 0,
        });
      }
    } catch {
      // ignore
    }
  }, [meta.storagePrefix]);

  const endlessPool = useMemo(() => {
    const preset = DIFFICULTY_PRESETS[difficulty];
    return operators.filter((op) => {
      if (!preset.rarities.includes(op.rarity)) return false;
      return Boolean(op.e1ImageUrl || op.e2ImageUrl);
    });
  }, [operators, difficulty]);

  const customPool = useMemo(() => {
    return operators.filter((op) => {
      if (!selectedRarities.includes(op.rarity)) return false;
      if (artFilter === "e2" && !op.e2ImageUrl) return false;
      if (artFilter === "e1" && !op.e1ImageUrl) return false;
      return Boolean(op.e1ImageUrl || op.e2ImageUrl);
    });
  }, [operators, selectedRarities, artFilter]);

  function toggleRarity(r: number) {
    setSelectedRarities((prev) =>
      prev.includes(r)
        ? prev.length > 1
          ? prev.filter((x) => x !== r)
          : prev
        : [...prev, r].sort((a, b) => b - a),
    );
  }

  function buildRoundForOperator(
    op: Operator,
    preferredArt: ArtFilter,
    seed: number,
  ): RoundState {
    let tier: "E1" | "E2";
    if (preferredArt === "e2" && op.e2ImageUrl) {
      tier = "E2";
    } else if (preferredArt === "e1" && op.e1ImageUrl) {
      tier = "E1";
    } else if (op.e1ImageUrl && op.e2ImageUrl) {
      tier = seed % 2 === 0 ? "E2" : "E1";
    } else {
      tier = op.e2ImageUrl ? "E2" : "E1";
    }

    const rawUrl = tier === "E2" ? op.e2ImageUrl! : op.e1ImageUrl!;
    return {
      operator: op,
      artTier: tier,
      artUrl: resolveAssetUrl(rawUrl) ?? rawUrl,
      seed,
    };
  }

  function startDailyRound() {
    if (operators.length === 0) return;
    const sorted = [...operators].sort((a, b) => a.id.localeCompare(b.id));
    const seed = hashString(`${meta.dailySeedPrefix}-${todayKey}`);
    const op = sorted[seed % sorted.length]!;
    const nextRound = buildRoundForOperator(op, "both", seed);
    setRound(nextRound);
    setPreviewArtTier(nextRound.artTier);
    setQuery("");
    setSelectedOp(null);
    setDropdownOpen(false);

    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(
          `${meta.storagePrefix}:daily:${todayKey}`,
        );
        if (raw) {
          const saved = JSON.parse(raw) as DailySavedResult;
          setStageIndex(saved.stage);
          setStatus(saved.won ? "won" : "lost");
          const savedOps = saved.guesses
            .map((id) => operators.find((o) => o.id === id))
            .filter((o): o is Operator => Boolean(o));
          setWrongGuesses(savedOps);
          return;
        }
      } catch {
        // ignore
      }
    }

    setStageIndex(0);
    setStatus("playing");
    setWrongGuesses([]);
  }

  function startEndlessRound(
    overrideDifficulty?: EndlessDifficulty,
    excludeId?: string,
  ) {
    const targetDiff = overrideDifficulty ?? difficulty;
    const preset = DIFFICULTY_PRESETS[targetDiff];
    const pool = operators.filter(
      (op) =>
        preset.rarities.includes(op.rarity) &&
        Boolean(op.e1ImageUrl || op.e2ImageUrl),
    );
    const activePool = pool.length > 0 ? pool : operators;
    if (activePool.length === 0) return;
    const candidates =
      excludeId && activePool.length > 1
        ? activePool.filter((o) => o.id !== excludeId)
        : activePool;
    const idx = Math.floor(Math.random() * candidates.length);
    const op = candidates[idx]!;
    const seed = Math.floor(Math.random() * 1_000_000);
    const nextRound = buildRoundForOperator(op, preset.artFilter, seed);
    setRound(nextRound);
    setPreviewArtTier(nextRound.artTier);
    setStageIndex(0);
    setStatus("playing");
    setWrongGuesses([]);
    setLastScoreSummary(null);
    setQuery("");
    setSelectedOp(null);
    setDropdownOpen(false);
  }

  function startCustomRound(excludeId?: string) {
    const pool = customPool.length > 0 ? customPool : operators;
    if (pool.length === 0) return;
    const candidates =
      excludeId && pool.length > 1
        ? pool.filter((o) => o.id !== excludeId)
        : pool;
    const idx = Math.floor(Math.random() * candidates.length);
    const op = candidates[idx]!;
    const seed = Math.floor(Math.random() * 1_000_000);
    const nextRound = buildRoundForOperator(op, artFilter, seed);
    setRound(nextRound);
    setPreviewArtTier(nextRound.artTier);
    setStageIndex(0);
    setStatus("playing");
    setWrongGuesses([]);
    setLastScoreSummary(null);
    setQuery("");
    setSelectedOp(null);
    setDropdownOpen(false);
  }

  useEffect(() => {
    if (mode === "daily") {
      startDailyRound();
    } else if (mode === "endless") {
      setEndlessStarted(false);
    } else {
      setCustomStarted(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, operators.length]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        inputWrapRef.current &&
        !inputWrapRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function renderCanvas() {
    const canvas = canvasRef.current;
    const img = loadedImgRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Backdrop
    if (isSilhouette && status === "playing") {
      const grad = ctx.createRadialGradient(
        W / 2,
        H / 2,
        30,
        W / 2,
        H / 2,
        W * 0.58,
      );
      grad.addColorStop(0, "#132a20");
      grad.addColorStop(1, "#060c09");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = "#080f0c";
      ctx.fillRect(0, 0, W, H);
    }

    const revealed = status !== "playing";
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const canvasRatio = W / H;
    let baseW = W;
    let baseH = H;
    if (imgRatio > canvasRatio) {
      baseH = W / imgRatio;
    } else {
      baseW = H * imgRatio;
    }

    const SILHOUETTE_SCALE = 0.92;

    if (isSilhouette && !revealed) {
      // Draw crisp single-color silhouette onto an offscreen canvas, then composite onto backdrop
      const off = document.createElement("canvas");
      off.width = W;
      off.height = H;
      const octx = off.getContext("2d");
      if (!octx) return;

      const drawW = baseW * SILHOUETTE_SCALE;
      const drawH = baseH * SILHOUETTE_SCALE;
      const dx = (W - drawW) / 2;
      const dy = (H - drawH) / 2;

      octx.imageSmoothingEnabled = true;
      octx.drawImage(img, dx, dy, drawW, drawH);
      octx.globalCompositeOperation = "source-in";
      octx.fillStyle = "#10b981";
      octx.fillRect(0, 0, W, H);

      ctx.drawImage(off, 0, 0);
      return;
    }

    const spec = activeStages[Math.min(stageIndex, maxStages - 1)]!;
    const zoom = isSilhouette ? SILHOUETTE_SCALE : revealed ? 1.0 : spec.zoom;
    const drawW = baseW * zoom;
    const drawH = baseH * zoom;

    const fx = revealed || isSilhouette ? 0.5 : focalRef.current.x;
    const fy = revealed || isSilhouette ? 0.5 : focalRef.current.y;

    let dx = W / 2 - fx * drawW;
    let dy = H / 2 - fy * drawH;

    if (zoom <= 1.05) {
      dx = (W - drawW) / 2;
      dy = (H - drawH) / 2;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }

  const activeDisplayUrl = useMemo(() => {
    if (!round) return null;
    if (status !== "playing") {
      const raw =
        previewArtTier === "E2" && round.operator.e2ImageUrl
          ? round.operator.e2ImageUrl
          : round.operator.e1ImageUrl || round.artUrl;
      return resolveAssetUrl(raw) ?? raw;
    }
    return round.artUrl;
  }, [round, status, previewArtTier]);

  useEffect(() => {
    if (!activeDisplayUrl || !round) return;
    let cancelled = false;
    loadedImgRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    setImgLoading(true);
    setImgError(false);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      loadedImgRef.current = img;
      if (!isSilhouette) {
        focalRef.current = pickFocalPoint(img, round.seed);
      }
      setImgLoading(false);
      renderCanvas();
    };
    img.onerror = () => {
      if (cancelled) return;
      const fallbackRaw =
        round.artTier === "E2" && round.operator.e1ImageUrl
          ? round.operator.e1ImageUrl
          : round.operator.imageUrl;
      const fallbackUrl = resolveAssetUrl(fallbackRaw) ?? fallbackRaw;
      if (fallbackUrl !== activeDisplayUrl) {
        const fb = new Image();
        fb.crossOrigin = "anonymous";
        fb.onload = () => {
          if (cancelled) return;
          loadedImgRef.current = fb;
          if (!isSilhouette) {
            focalRef.current = pickFocalPoint(fb, round.seed);
          }
          setImgLoading(false);
          renderCanvas();
        };
        fb.onerror = () => {
          if (!cancelled) {
            setImgLoading(false);
            setImgError(true);
          }
        };
        fb.src = fallbackUrl;
      } else {
        setImgLoading(false);
        setImgError(true);
      }
    };
    img.src = activeDisplayUrl;

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDisplayUrl, round?.seed]);

  useEffect(() => {
    if (!imgLoading && loadedImgRef.current) {
      renderCanvas();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageIndex, status, imgLoading]);

  const wrongIds = useMemo(
    () => new Set(wrongGuesses.map((o) => o.id)),
    [wrongGuesses],
  );

  const suggestions = useMemo(() => {
    const q = query.trim();
    if (!q || selectedOp) return [];
    const remaining = operators.filter((op) => !wrongIds.has(op.id));
    return searchAndRankOperators(remaining, q, { limit: 12 });
  }, [operators, query, selectedOp, wrongIds]);

  function persistDaily(won: boolean, finalStage: number, guesses: Operator[]) {
    if (mode !== "daily" || typeof window === "undefined") return;
    const payload: DailySavedResult = {
      date: todayKey,
      won,
      stage: finalStage,
      points: won ? STAGES[finalStage]!.points : 0,
      guesses: guesses.map((g) => g.id),
    };
    window.localStorage.setItem(
      `${meta.storagePrefix}:daily:${todayKey}`,
      JSON.stringify(payload),
    );
  }

  function updateStreakStats(won: boolean, basePoints: number) {
    const computeNext = (cur: EndlessStats): EndlessStats => {
      if (won) {
        const streakBonus = Math.min(cur.streak * 10, 50);
        const totalEarned = basePoints + streakBonus;
        const nextScore = cur.score + totalEarned;
        const nextStreak = cur.streak + 1;
        const isNewBest = nextScore > cur.bestScore;
        setLastScoreSummary({
          basePoints,
          streakBonus,
          totalEarned,
          runScore: nextScore,
          isNewBest,
        });
        return {
          score: nextScore,
          bestScore: Math.max(cur.bestScore, nextScore),
          streak: nextStreak,
          bestStreak: Math.max(cur.bestStreak, nextStreak),
          totalSolved: cur.totalSolved + 1,
        };
      }
      setLastScoreSummary({
        basePoints: 0,
        streakBonus: 0,
        totalEarned: 0,
        runScore: cur.score,
        isNewBest: false,
      });
      return {
        ...cur,
        score: 0,
        streak: 0,
      };
    };

    if (mode === "endless") {
      setEndlessStatsByDiff((prev) => {
        const nextForDiff = computeNext(prev[difficulty]);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            `${meta.storagePrefix}:endless:${difficulty}`,
            JSON.stringify(nextForDiff),
          );
        }
        return { ...prev, [difficulty]: nextForDiff };
      });
    } else if (mode === "custom") {
      setCustomStats((prev) => {
        const next = computeNext(prev);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            `${meta.storagePrefix}:custom`,
            JSON.stringify(next),
          );
        }
        return next;
      });
    }
  }

  function handleGuess() {
    if (!round || !selectedOp || status !== "playing") return;

    if (selectedOp.id === round.operator.id) {
      const earned = activeStages[Math.min(stageIndex, maxStages - 1)]!.points;
      setStatus("won");
      persistDaily(true, stageIndex, wrongGuesses);
      updateStreakStats(true, earned);
    } else {
      const nextWrong = [...wrongGuesses, selectedOp];
      setWrongGuesses(nextWrong);
      if (stageIndex + 1 >= maxStages) {
        setStatus("lost");
        persistDaily(false, stageIndex, nextWrong);
        updateStreakStats(false, 0);
      } else {
        setStageIndex((s) => s + 1);
      }
    }

    setSelectedOp(null);
    setQuery("");
    setDropdownOpen(false);
    setActiveIdx(0);
  }

  function handleNextStage() {
    if (!round || status !== "playing") return;
    if (stageIndex + 1 >= maxStages) {
      setStatus("lost");
      persistDaily(false, stageIndex, wrongGuesses);
      updateStreakStats(false, 0);
    } else {
      setStageIndex((s) => s + 1);
    }
  }

  function handleShareDaily() {
    if (!round || typeof navigator === "undefined") return;
    const pts = status === "won" ? STAGES[stageIndex]!.points : 0;
    const squares = STAGES.map((_, idx) => {
      if (status === "won" && idx === stageIndex) return "🟩";
      if (idx < stageIndex) return "🟥";
      if (status === "lost") return "🟥";
      return "⬛";
    }).join("");
    const text = `KAL'SITE // ${meta.shareTitle} (${todayKey})\n${squares} ${status === "won" ? `${pts} pts (${round.artTier})` : "X/5"}\n${window.location.href}`;
    void navigator.clipboard.writeText(text);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1800);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!dropdownOpen || suggestions.length === 0) {
      if (e.key === "Enter" && selectedOp) {
        e.preventDefault();
        handleGuess();
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx(
        (prev) => (prev - 1 + suggestions.length) % suggestions.length,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const picked = suggestions[activeIdx];
      if (picked) {
        setSelectedOp(picked);
        setQuery(formatOperatorName(picked));
        setDropdownOpen(false);
      }
    } else if (e.key === "Escape") {
      setDropdownOpen(false);
    }
  }

  if (operators.length === 0) {
    return (
      <div className="max-w-xl mx-auto w-full px-4 py-16 text-center space-y-3">
        <p className="text-sm font-bold uppercase tracking-wider text-rose-400">
          UNABLE TO LOAD OPERATORS
        </p>
        <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
          Operators couldn&apos;t be loaded right now. Please refresh or try
          again in a moment.
        </p>
        <Link href="/games">
          <Button variant="outline" size="sm">
            BACK TO GAMES
          </Button>
        </Link>
      </div>
    );
  }

  if (mode === "daily" && !round) {
    return (
      <div className="max-w-6xl mx-auto w-full px-4 py-12 text-center text-xs text-[var(--muted-foreground)]">
        Loading Operator artwork...
      </div>
    );
  }

  const currentSpec = activeStages[Math.min(stageIndex, maxStages - 1)]!;
  const revealed = status !== "playing";
  const op = round?.operator ?? null;
  const activeStats =
    mode === "endless" ? endlessStatsByDiff[difficulty] : customStats;

  return (
    <div className="max-w-6xl mx-auto w-full px-3 sm:px-4 py-6 sm:py-10 space-y-5">
      {/* TOP NAV */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/games"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Games
        </Link>

        {/* MODE SWITCHER */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode("daily")}
            className={`h-8 px-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider border transition-colors ${
              mode === "daily"
                ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            DAILY
          </button>
          <button
            type="button"
            onClick={() => setMode("endless")}
            className={`h-8 px-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider border transition-colors ${
              mode === "endless"
                ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            <InfinityIcon className="h-3.5 w-3.5" />
            ENDLESS
          </button>
          <button
            type="button"
            onClick={() => setMode("custom")}
            className={`h-8 px-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider border transition-colors ${
              mode === "custom"
                ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            CUSTOM
          </button>
        </div>
      </div>

      {/* HEADER */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--primary)]">
            SOLO
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-wider">
            {meta.title}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            {meta.subtitle}
          </p>
        </div>

        {mode === "daily" ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3.5 py-2 border border-[var(--border)] bg-[var(--card)]">
              <span className="block text-[9px] uppercase tracking-widest text-[var(--muted-foreground)]">
                DAILY · {todayKey}
              </span>
              <span className="text-lg font-bold tabular-nums text-[var(--primary)]">
                {revealed
                  ? status === "won"
                    ? `${currentSpec.points} / 100 PTS`
                    : "0 / 100 PTS"
                  : `${currentSpec.points} PTS AVAILABLE`}
              </span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 w-full md:w-auto">
            <div className="px-3.5 py-2 border border-[var(--primary)]/60 bg-[var(--primary)]/10">
              <span className="block text-[9px] font-bold uppercase tracking-widest text-[var(--primary)]">
                SCORE
              </span>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <strong className="text-xl sm:text-2xl font-bold tabular-nums leading-none text-[var(--foreground)]">
                  {activeStats.score.toLocaleString()}
                </strong>
                {lastScoreSummary && lastScoreSummary.totalEarned > 0 && (
                  <span className="text-[10px] font-bold text-emerald-400 tabular-nums">
                    +{lastScoreSummary.totalEarned}
                  </span>
                )}
              </div>
            </div>

            <div className="px-3.5 py-2 border border-amber-500/40 bg-amber-500/5">
              <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-amber-400">
                <Trophy className="h-3 w-3" />
                BEST SCORE
              </span>
              <strong className="block text-xl sm:text-2xl font-bold tabular-nums leading-none mt-0.5 text-[var(--foreground)]">
                {activeStats.bestScore.toLocaleString()}
              </strong>
            </div>

            <div className="px-3.5 py-2 border border-[var(--border)] bg-[var(--card)]">
              <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-orange-400">
                <Flame className="h-3 w-3" />
                STREAK
              </span>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <strong className="text-xl sm:text-2xl font-bold tabular-nums leading-none text-[var(--foreground)]">
                  {activeStats.streak}
                </strong>
                <span className="text-[10px] text-[var(--muted-foreground)] tabular-nums">
                  {activeStats.streak >= 1
                    ? `+${Math.min(activeStats.streak * 10, 50)}`
                    : `best ${activeStats.bestStreak}`}
                </span>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ENDLESS DIFFICULTY PICKER */}
      {mode === "endless" && !endlessStarted ? (
        <section className="max-w-2xl mx-auto w-full border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 space-y-5">
          <div className="space-y-1 border-b border-[var(--border)] pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--primary)]">
              SELECT DIFFICULTY
            </h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Chain correct guesses for streak bonus points (up to +50/round).
              High scores are saved per difficulty.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {(["easy", "medium", "hard"] as const).map((diffId) => {
              const preset = DIFFICULTY_PRESETS[diffId];
              const selected = difficulty === diffId;
              const stats = endlessStatsByDiff[diffId];
              const poolCount = operators.filter(
                (o) =>
                  preset.rarities.includes(o.rarity) &&
                  Boolean(o.e1ImageUrl || o.e2ImageUrl),
              ).length;
              return (
                <button
                  key={diffId}
                  type="button"
                  onClick={() => setDifficulty(diffId)}
                  className={`p-4 text-left border transition-colors flex flex-col justify-between gap-3 ${
                    selected
                      ? "border-[var(--primary)] bg-[var(--primary)]/10"
                      : "border-[var(--border)] bg-[var(--background)] hover:border-[var(--primary)]/50"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${preset.badgeClass}`}
                      >
                        {preset.label}
                      </span>
                      <span className="text-[10px] text-[var(--muted-foreground)] tabular-nums">
                        {poolCount} ops
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed">
                      {isSilhouette
                        ? preset.silhouetteSummary
                        : preset.zoomSummary}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[var(--border)]/60 space-y-1 text-[10px] tabular-nums">
                    <div className="flex items-center justify-between">
                      <span className="text-amber-400 font-semibold">
                        BEST SCORE
                      </span>
                      <strong className="text-xs text-[var(--foreground)]">
                        {stats.bestScore.toLocaleString()} PTS
                      </strong>
                    </div>
                    <div className="flex items-center justify-between text-[var(--muted-foreground)]">
                      <span>BEST STREAK</span>
                      <strong className="text-[var(--foreground)]">
                        {stats.bestStreak}
                      </strong>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
              SELECTED:{" "}
              <strong className="text-[var(--foreground)]">
                {activeDifficultyPreset.label}
              </strong>{" "}
              ({endlessPool.length} operators)
            </span>
            <Button
              size="lg"
              className="w-full sm:w-auto"
              disabled={endlessPool.length === 0}
              onClick={() => {
                setEndlessStarted(true);
                startEndlessRound(difficulty);
              }}
            >
              START ENDLESS
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      ) : mode === "custom" && !customStarted ? (
        <section className="max-w-2xl mx-auto w-full border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 space-y-5">
          <div className="space-y-1 border-b border-[var(--border)] pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--primary)]">
              CUSTOM SETUP
            </h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Pick the artwork type and Operator rarity pool before starting.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
              ARTWORK
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "both", label: "E1 + E2" },
                  { id: "e1", label: "E1 ONLY" },
                  { id: "e2", label: "E2 ONLY" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setArtFilter(opt.id)}
                  className={`h-9 px-3.5 border text-xs font-semibold uppercase tracking-wider transition-colors ${
                    artFilter === opt.id
                      ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                      : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                RARITY POOL
              </p>
              <button
                type="button"
                onClick={() => setSelectedRarities([...ALL_RARITIES])}
                className="text-[10px] uppercase tracking-wider text-[var(--primary)] hover:underline"
              >
                SELECT ALL
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_RARITIES.map((r) => {
                const active = selectedRarities.includes(r);
                const disabledForE2 = artFilter === "e2" && r < 4;
                return (
                  <button
                    key={r}
                    type="button"
                    disabled={disabledForE2}
                    onClick={() => toggleRarity(r)}
                    className={`h-9 px-3.5 border text-xs font-semibold transition-colors ${
                      active && !disabledForE2
                        ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                        : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    } disabled:opacity-35`}
                  >
                    {r}★
                  </button>
                );
              })}
            </div>
            {artFilter === "e2" && (
              <p className="text-[11px] text-[var(--muted-foreground)]">
                1★–3★ Operators do not have E2 artwork.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
              MATCHING POOL:{" "}
              <strong className="text-[var(--foreground)]">
                {customPool.length}
              </strong>{" "}
              OPERATORS
            </span>
            <Button
              size="lg"
              className="w-full sm:w-auto"
              disabled={customPool.length === 0}
              onClick={() => {
                setCustomStarted(true);
                startCustomRound();
              }}
            >
              START CUSTOM
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      ) : (
        <>
          {mode === "endless" && (
            <div className="flex flex-wrap items-center justify-between gap-2 border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-[11px]">
              <div className="flex flex-wrap items-center gap-2 text-[var(--muted-foreground)]">
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${activeDifficultyPreset.badgeClass}`}
                >
                  {activeDifficultyPreset.label}
                </span>
                <span>
                  {isSilhouette
                    ? activeDifficultyPreset.silhouetteSummary
                    : activeDifficultyPreset.zoomSummary}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEndlessStarted(false)}
              >
                CHANGE DIFFICULTY
              </Button>
            </div>
          )}

          {mode === "custom" && (
            <div className="flex flex-wrap items-center justify-between gap-2 border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-[11px]">
              <div className="flex flex-wrap items-center gap-2 text-[var(--muted-foreground)]">
                <span>
                  ART:{" "}
                  <strong className="text-[var(--foreground)]">
                    {artFilter === "both"
                      ? "E1 + E2"
                      : artFilter === "e1"
                        ? "E1 ONLY"
                        : "E2 ONLY"}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  POOL:{" "}
                  <strong className="text-[var(--foreground)]">
                    {selectedRarities.map((r) => `${r}★`).join(", ")}
                  </strong>{" "}
                  ({customPool.length} ops)
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCustomStarted(false)}
              >
                CHANGE SETTINGS
              </Button>
            </div>
          )}

          {/* MAIN GAME GRID */}
          {round && op && (
            <div className="grid lg:grid-cols-12 gap-5 items-start">
              {/* LEFT: ART CANVAS */}
              <div className="lg:col-span-7 border border-[var(--border)] bg-[var(--card)] overflow-hidden">
                <div className="h-10 px-4 border-b border-[var(--border)] flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider">
                  <span className="font-bold text-[var(--primary)]">
                    {revealed
                      ? "REVEALED"
                      : isSilhouette
                        ? "SILHOUETTE"
                        : `STAGE ${stageIndex + 1} / ${maxStages}`}
                  </span>
                  {revealed && op.e1ImageUrl && op.e2ImageUrl ? (
                    <div className="flex items-center gap-1">
                      {(["E1", "E2"] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setPreviewArtTier(tier)}
                          className={`h-6 px-2 text-[10px] border ${
                            previewArtTier === tier
                              ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                              : "border-[var(--border)] text-[var(--muted-foreground)]"
                          }`}
                        >
                          {tier}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[var(--muted-foreground)] tabular-nums">
                      {revealed
                        ? status === "won"
                          ? `+${currentSpec.points} PTS`
                          : "0 PTS"
                        : `${currentSpec.points} PTS`}
                    </span>
                  )}
                </div>

                <div className="relative aspect-square w-full max-h-[520px] bg-[#080f0c] flex items-center justify-center">
                  <canvas
                    ref={canvasRef}
                    width={640}
                    height={640}
                    className="w-full h-full object-contain"
                  />
                  {imgLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#080f0c] text-xs text-[var(--muted-foreground)]">
                      Loading artwork...
                    </div>
                  )}
                  {imgError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs text-rose-400 p-4 text-center">
                      Could not load artwork for this Operator.
                    </div>
                  )}
                </div>

                {/* STAGE PROGRESS BAR */}
                <div
                  className={`grid ${maxStages === 3 ? "grid-cols-3" : "grid-cols-5"} border-t border-[var(--border)] divide-x divide-[var(--border)] text-center text-[10px]`}
                >
                  {activeStages.map((st, idx) => {
                    const isCurrent =
                      status === "playing" && idx === stageIndex;
                    const isWonHere = status === "won" && idx === stageIndex;
                    const isPast = idx < stageIndex || status === "lost";
                    return (
                      <div
                        key={st.points}
                        className={`py-2 font-semibold tabular-nums ${
                          isWonHere
                            ? "bg-emerald-500/20 text-emerald-400"
                            : isCurrent
                              ? "bg-[var(--primary)]/15 text-[var(--primary)]"
                              : isPast
                                ? "bg-rose-500/10 text-rose-400/70"
                                : "text-[var(--muted-foreground)]"
                        }`}
                      >
                        {st.points}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT: GUESSING & HINTS */}
              <div className="lg:col-span-5 space-y-4">
                {revealed ? (
                  <div
                    className={`border p-5 space-y-4 ${
                      status === "won"
                        ? "border-emerald-500/50 bg-emerald-500/10"
                        : "border-rose-500/50 bg-rose-500/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${
                          status === "won"
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        <Sparkles className="h-4 w-4" />
                        {status === "won"
                          ? mode !== "daily" && lastScoreSummary
                            ? `CORRECT! +${lastScoreSummary.totalEarned} PTS`
                            : `CORRECT! +${currentSpec.points} PTS`
                          : "OUT OF ATTEMPTS"}
                      </span>
                      <Link
                        href={`/operators/${op.slug}`}
                        className="text-[11px] text-[var(--primary)] hover:underline"
                      >
                        VIEW OPERATOR →
                      </Link>
                    </div>

                    {mode !== "daily" && lastScoreSummary && (
                      <div className="border border-[var(--border)] bg-[var(--background)]/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                        {status === "won" ? (
                          <>
                            <span className="text-[var(--muted-foreground)]">
                              +{lastScoreSummary.basePoints} base
                              {lastScoreSummary.streakBonus > 0 && (
                                <span className="text-orange-400 font-semibold">
                                  {" "}
                                  +{lastScoreSummary.streakBonus} streak bonus
                                </span>
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--foreground)]">
                              RUN: {lastScoreSummary.runScore.toLocaleString()}{" "}
                              PTS
                              {lastScoreSummary.isNewBest && (
                                <span className="px-1.5 py-0.5 text-[9px] uppercase tracking-wider border border-amber-500/50 bg-amber-500/15 text-amber-400">
                                  NEW BEST!
                                </span>
                              )}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-rose-300">
                              Run ended · Streak reset
                            </span>
                            <span className="font-bold text-[var(--foreground)]">
                              FINAL SCORE:{" "}
                              {lastScoreSummary.runScore.toLocaleString()} PTS
                            </span>
                          </>
                        )}
                      </div>
                    )}

                    <div className="border border-[var(--border)] bg-[var(--card)] p-3.5 flex items-center gap-3">
                      <OperatorPortraitBadge operator={op} size="lg" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-base font-bold break-words">
                          {formatOperatorName(op)}
                        </p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <RarityStars rarity={op.rarity} />
                          <ClassBadge operatorClass={op.operatorClass} />
                          <span className="text-[11px] text-[var(--muted-foreground)]">
                            {op.branch}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--muted-foreground)]">
                          {op.cnName}
                          {op.faction ? ` · ${op.faction}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {mode === "daily" ? (
                        <>
                          <Button
                            size="md"
                            className="flex-1"
                            onClick={handleShareDaily}
                          >
                            {copiedShare ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                COPIED RESULT
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                SHARE DAILY
                              </>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="md"
                            onClick={() => setMode("endless")}
                          >
                            PLAY ENDLESS
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="lg"
                          className="w-full"
                          onClick={() =>
                            mode === "endless"
                              ? startEndlessRound(difficulty, op.id)
                              : startCustomRound(op.id)
                          }
                        >
                          NEXT OPERATOR
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">
                      GUESS THE OPERATOR
                    </p>

                    <div ref={inputWrapRef} className="relative">
                      <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] pointer-events-none" />
                      <input
                        type="text"
                        value={
                          selectedOp ? formatOperatorName(selectedOp) : query
                        }
                        onFocus={() => {
                          if (query.trim().length > 0 && !selectedOp) {
                            setDropdownOpen(true);
                          }
                        }}
                        onKeyDown={handleKeyDown}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (selectedOp) setSelectedOp(null);
                          setQuery(val);
                          setDropdownOpen(val.trim().length > 0);
                          setActiveIdx(0);
                        }}
                        placeholder="Type an Operator name..."
                        className="w-full h-10 pl-9 pr-9 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
                      />
                      {(selectedOp || query) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOp(null);
                            setQuery("");
                            setDropdownOpen(false);
                          }}
                          aria-label="Clear search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}

                      {dropdownOpen &&
                        !selectedOp &&
                        query.trim().length > 0 &&
                        suggestions.length > 0 && (
                          <ul className="absolute top-full mt-1 left-0 right-0 max-h-60 overflow-y-auto border border-[var(--border)] bg-[var(--card)] shadow-2xl z-30 divide-y divide-[var(--border)]">
                            {suggestions.map((item, idx) => (
                              <li key={item.id}>
                                <button
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    setSelectedOp(item);
                                    setQuery(formatOperatorName(item));
                                    setDropdownOpen(false);
                                  }}
                                  className={`w-full px-3 py-2 flex items-center gap-2.5 text-left transition-colors ${
                                    idx === activeIdx
                                      ? "bg-[var(--primary)]/15"
                                      : "hover:bg-[var(--secondary)]"
                                  }`}
                                >
                                  <OperatorPortraitBadge
                                    operator={item}
                                    size="sm"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-xs font-bold truncate">
                                        {formatOperatorName(item)}
                                      </span>
                                      <RarityStars rarity={item.rarity} />
                                    </div>
                                    <p className="text-[10px] text-[var(--muted-foreground)] truncate">
                                      {item.operatorClass} · {item.branch} ·{" "}
                                      {item.cnName}
                                    </p>
                                  </div>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="md"
                        className="flex-1"
                        disabled={!selectedOp}
                        onClick={handleGuess}
                      >
                        GUESS
                      </Button>
                      <Button
                        variant="outline"
                        size="md"
                        onClick={handleNextStage}
                        title={meta.skipTitle}
                      >
                        {isSilhouette ? (
                          <HelpCircle className="h-3.5 w-3.5" />
                        ) : (
                          <ZoomOut className="h-3.5 w-3.5" />
                        )}
                        {stageIndex + 1 >= maxStages
                          ? "GIVE UP"
                          : meta.skipLabel}
                      </Button>
                    </div>
                  </div>
                )}

                {/* HINTS */}
                <div className="border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--primary)]">
                    HINTS
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="border border-[var(--border)] bg-[var(--background)] p-2.5">
                      <span className="block text-[9px] uppercase text-[var(--muted-foreground)]">
                        RARITY &amp; CLASS
                      </span>
                      <span className="font-semibold mt-0.5 block">
                        {stageIndex >= 1 || revealed
                          ? `${op.rarity}★ ${op.operatorClass}`
                          : "Locked (Stage 2)"}
                      </span>
                    </div>
                    <div className="border border-[var(--border)] bg-[var(--background)] p-2.5">
                      <span className="block text-[9px] uppercase text-[var(--muted-foreground)]">
                        BRANCH &amp; GENDER
                      </span>
                      <span className="font-semibold mt-0.5 block">
                        {stageIndex >= 2 || revealed
                          ? `${op.branch}${op.gender ? ` · ${op.gender}` : ""}`
                          : "Locked (Stage 3)"}
                      </span>
                    </div>
                    {maxStages >= 4 && (
                      <div className="border border-[var(--border)] bg-[var(--background)] p-2.5">
                        <span className="block text-[9px] uppercase text-[var(--muted-foreground)]">
                          RACE &amp; FACTION
                        </span>
                        <span className="font-semibold mt-0.5 block">
                          {stageIndex >= 3 || revealed
                            ? `${op.race || "Unknown"}${op.faction ? ` · ${op.faction}` : ""}`
                            : "Locked (Stage 4)"}
                        </span>
                      </div>
                    )}
                    {maxStages >= 5 && (
                      <div className="border border-[var(--border)] bg-[var(--background)] p-2.5">
                        <span className="block text-[9px] uppercase text-[var(--muted-foreground)]">
                          CN NAME
                        </span>
                        <span className="font-semibold mt-0.5 block">
                          {stageIndex >= 4 || revealed
                            ? op.cnName
                            : "Locked (Stage 5)"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* PREVIOUS WRONG GUESSES */}
                {wrongGuesses.length > 0 && (
                  <div className="border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-400">
                      WRONG GUESSES ({wrongGuesses.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {wrongGuesses.map((g) => (
                        <span
                          key={g.id}
                          className="inline-flex items-center gap-1.5 px-2 py-1 border border-rose-500/35 bg-rose-500/10 text-xs text-rose-300"
                        >
                          <X className="h-3 w-3 text-rose-400" />
                          {formatOperatorName(g)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
