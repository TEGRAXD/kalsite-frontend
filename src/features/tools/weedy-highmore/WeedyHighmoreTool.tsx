"use client";

import { useEffect, useMemo } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  RotateCcw,
  ShieldAlert,
  Table2,
  Terminal,
} from "lucide-react";
import {
  DEFAULT_CONDITIONS,
  DIFFICULTY_OPTIONS,
  WEEDY_MOD_X_OPTIONS,
  WEEDY_S3_INITIAL_SP,
  WEEDY_S3_MAX_SP,
  calculateWeedyTiming,
  formatOrdinal,
  generateRecommendedMatrix,
  getDynamicAutoAtkPlan,
  getWeedyModXSpec,
  type AutoAtkSelection,
  type DifficultyTier,
  type OutcomeKind,
  type WeedyBaseConditions,
  type WeedyModXLevel,
} from "./calculator";
import { StageMap } from "./StageMap";
import { VideoExamples } from "./VideoExamples";
import type { ResolvedHolemoreVideo } from "./videos";
import {
  useHolemoreStore,
  type HolemoreEffectKey,
} from "@/stores/useHolemoreStore";

interface EffectOption {
  key: HolemoreEffectKey;
  label: string;
}

const EFFECT_OPTIONS: readonly EffectOption[] = [
  { key: "caerulaArbor", label: "Caerula Arbor" },
  { key: "painfulHappiness", label: "Painful Happiness" },
  { key: "paralysisCancels", label: "Paralysis Cancels" },
];

function getOutcomeToneClasses(kind: OutcomeKind): {
  panel: string;
  badge: string;
  headline: string;
} {
  switch (kind) {
    case "deploy-cue":
    case "wait-deploy":
      return {
        panel: "border-[var(--primary)]/70 bg-[var(--primary)]/[0.07]",
        badge:
          "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]",
        headline: "text-[var(--foreground)]",
      };
    case "early-deploy":
    case "pushback":
      return {
        panel: "border-[var(--warning)]/70 bg-[var(--warning)]/[0.08]",
        badge: "border-[var(--warning)] bg-[var(--warning)] text-[#11161c]",
        headline: "text-[var(--foreground)]",
      };
    case "block":
      return {
        panel: "border-[var(--danger)]/60 bg-[var(--danger)]/[0.07]",
        badge: "border-[var(--danger)] bg-[var(--danger)] text-white",
        headline: "text-[var(--foreground)]",
      };
    case "invalid":
      return {
        panel: "border-[var(--danger)] bg-[var(--danger)]/10",
        badge: "border-[var(--danger)] bg-[var(--danger)] text-white",
        headline: "text-[var(--danger)]",
      };
  }
}

interface WeedyHighmoreToolProps {
  videos?: readonly ResolvedHolemoreVideo[];
}

export function WeedyHighmoreTool({ videos = [] }: WeedyHighmoreToolProps) {
  const difficulty = useHolemoreStore((s) => s.difficulty);
  const weedyModX = useHolemoreStore((s) => s.weedyModX);
  const initialSpBuffRaw = useHolemoreStore((s) => s.initialSpBuffRaw);
  const caerulaArbor = useHolemoreStore((s) => s.caerulaArbor);
  const painfulHappiness = useHolemoreStore((s) => s.painfulHappiness);
  const paralysisCancels = useHolemoreStore((s) => s.paralysisCancels);
  const otherSlowRaw = useHolemoreStore((s) => s.otherSlowRaw);
  const manualSelection = useHolemoreStore((s) => s.manualSelection);
  const highlightedAtk = useHolemoreStore((s) => s.highlightedAtk);
  const guideOpen = useHolemoreStore((s) => s.guideOpen);
  const cueView = useHolemoreStore((s) => s.cueView);
  const formulasOpen = useHolemoreStore((s) => s.formulasOpen);
  const matrixOpen = useHolemoreStore((s) => s.matrixOpen);

  const updateDifficulty = useHolemoreStore((s) => s.setDifficulty);
  const updateWeedyModX = useHolemoreStore((s) => s.setWeedyModX);
  const updateInitialSpBuff = useHolemoreStore((s) => s.setInitialSpBuffRaw);
  const toggleEffect = useHolemoreStore((s) => s.toggleEffect);
  const updateOtherSlow = useHolemoreStore((s) => s.setOtherSlowRaw);
  const setManualSelection = useHolemoreStore((s) => s.setManualSelection);
  const setHighlightedAtk = useHolemoreStore((s) => s.setHighlightedAtk);
  const toggleGuideOpen = useHolemoreStore((s) => s.toggleGuideOpen);
  const setCueView = useHolemoreStore((s) => s.setCueView);
  const toggleFormulasOpen = useHolemoreStore((s) => s.toggleFormulasOpen);
  const toggleMatrixOpen = useHolemoreStore((s) => s.toggleMatrixOpen);
  const applyMatrixRow = useHolemoreStore((s) => s.applyMatrixRow);
  const resetAll = useHolemoreStore((s) => s.resetAll);

  useEffect(() => {
    void useHolemoreStore.persist.rehydrate();
  }, []);

  const otherSlow = otherSlowRaw.trim() === "" ? 0 : Number(otherSlowRaw);
  const initialSpBuff =
    initialSpBuffRaw.trim() === "" ? 0 : Math.max(0, Number(initialSpBuffRaw));

  const conditions: WeedyBaseConditions = useMemo(
    () => ({
      difficulty,
      weedyModX,
      initialSpBuff: Number.isFinite(initialSpBuff) ? initialSpBuff : 0,
      caerulaArbor,
      painfulHappiness,
      paralysisCancels,
      otherSlow: Number.isFinite(otherSlow) ? otherSlow : 0,
    }),
    [
      difficulty,
      weedyModX,
      initialSpBuff,
      caerulaArbor,
      painfulHappiness,
      paralysisCancels,
      otherSlow,
    ],
  );

  const plan = useMemo(() => getDynamicAutoAtkPlan(conditions), [conditions]);

  // Active selection falls back to recommended whenever manualSelection is null or no longer valid
  const activeSelection: AutoAtkSelection = useMemo(() => {
    if (
      manualSelection !== null &&
      plan.options.some((opt) => opt.value === manualSelection)
    ) {
      return manualSelection;
    }
    return plan.recommended;
  }, [manualSelection, plan]);

  const result = useMemo(() => {
    if (plan.isInvalid) {
      return calculateWeedyTiming({ ...conditions, autoAtk: 1 });
    }
    const found = plan.options.find((opt) => opt.value === activeSelection);
    if (found) return found.result;
    return calculateWeedyTiming({ ...conditions, autoAtk: 1 });
  }, [plan, activeSelection, conditions]);

  const recommendedMatrix = useMemo(
    () =>
      matrixOpen
        ? generateRecommendedMatrix(
          conditions.difficulty,
          conditions.weedyModX,
          conditions.initialSpBuff,
          conditions.otherSlow,
        )
        : [],
    [
      matrixOpen,
      conditions.difficulty,
      conditions.weedyModX,
      conditions.initialSpBuff,
      conditions.otherSlow,
    ],
  );

  const isModified =
    difficulty !== DEFAULT_CONDITIONS.difficulty ||
    weedyModX !== DEFAULT_CONDITIONS.weedyModX ||
    conditions.initialSpBuff !== DEFAULT_CONDITIONS.initialSpBuff ||
    caerulaArbor !== DEFAULT_CONDITIONS.caerulaArbor ||
    painfulHappiness !== DEFAULT_CONDITIONS.painfulHappiness ||
    paralysisCancels !== DEFAULT_CONDITIONS.paralysisCancels ||
    otherSlow !== DEFAULT_CONDITIONS.otherSlow ||
    activeSelection !== plan.recommended;

  const effectStateMap = {
    caerulaArbor,
    painfulHappiness,
    paralysisCancels,
  };

  const tone = getOutcomeToneClasses(result.kind);

  const recommendedLabel =
    plan.recommended === "block"
      ? "Block"
      : `${formatOrdinal(plan.recommended)} atk`;

  return (
    <div className="space-y-6">
      {/* HOW TO USE */}
      <section className="border border-[var(--border)] bg-[var(--card)]">
        <button
          type="button"
          onClick={toggleGuideOpen}
          aria-expanded={guideOpen}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--muted)]/40 transition-colors"
        >
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--foreground)]">
            <BookOpen className="h-3.5 w-3.5 text-[var(--primary)]" />
            How to Use
          </span>
          <span className="inline-flex items-center gap-2.5 text-[11px] text-[var(--muted-foreground)]">
            <span className="hidden sm:inline">
              Pause-deploy &amp; visual cue reference
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${guideOpen ? "rotate-180" : ""
                }`}
            />
          </span>
        </button>

        {guideOpen && (
          <div className="border-t border-[var(--border)] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)]">
            {/* Left: Pause-Deploy note + Step-by-step usage */}
            <div className="lg:col-span-6 p-4 space-y-3.5">
              <div className="border-b border-[var(--border)] pb-3 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--foreground)]">
                  Note on 0-frame deploy
                </p>
                <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed">
                  This tech used to need tight 0-frame deploys. Since Arknights
                  now supports deploying while paused.
                </p>
              </div>

              <ol className="divide-y divide-[var(--border)]/60">
                <li className="pb-3 grid grid-cols-[1.75rem_1fr] gap-2.5">
                  <span className="text-xs font-bold tabular-nums text-[var(--primary)] leading-5">
                    01
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[var(--foreground)]">
                      Set the run conditions below
                    </p>
                    <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed">
                      Pick Difficulty{" "}
                      <span className="text-[var(--primary)] font-medium">
                        (best used at D9 or higher)
                      </span>
                      , Weedy Mod X (E2 S3M3), any extra Initial SP, and active
                      effects or slows.{" "}
                      <span className="text-[var(--warning)] font-medium">
                        For first-timers, try to avoid movement speed or ASPD
                        relics so Highmore's timing stays standard.
                      </span>
                    </p>
                  </div>
                </li>

                <li className="py-3 grid grid-cols-[1.75rem_1fr] gap-2.5">
                  <span className="text-xs font-bold tabular-nums text-[var(--primary)] leading-5">
                    02
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[var(--foreground)]">
                      Have bait and a blockshifter ready
                    </p>
                    <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed">
                      Bring a medic or 1-2 cheap fodders to tank Highmore's
                      attacks, plus one spare ground operator for the
                      blockshift.
                    </p>
                  </div>
                </li>

                <li className="py-3 grid grid-cols-[1.75rem_1fr] gap-2.5">
                  <span className="text-xs font-bold tabular-nums text-[var(--primary)] leading-5">
                    03
                  </span>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs font-semibold text-[var(--foreground)]">
                        Track the visual cue
                      </p>
                      <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed">
                        Wait or deploy early by the calculator's timing. Use an
                        already-retreated operator's redeploy cooldown as a
                        timer (e.g. cue at 40.9 with a 0.2s wait, advance to
                        40.7).
                      </p>
                    </div>
                    <Image
                      src="/holemore_timer.png"
                      alt="Operator redeploy cooldown timer at 40.9 seconds"
                      width={177}
                      height={183}
                      quality={90}
                      className="w-[72px] h-auto shrink-0 border border-[var(--border)] bg-[var(--background)] block"
                    />
                  </div>
                </li>

                <li className="py-3 grid grid-cols-[1.75rem_1fr] gap-2.5">
                  <span className="text-xs font-bold tabular-nums text-[var(--primary)] leading-5">
                    04
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[var(--foreground)]">
                      Deploy Weedy and the Water Cannon
                    </p>
                    <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed">
                      Deploy Weedy on B9 facing left and the Water Cannon on B10
                      facing up.
                    </p>
                  </div>
                </li>

                <li className="pt-3 grid grid-cols-[1.75rem_1fr] gap-2.5">
                  <span className="text-xs font-bold tabular-nums text-[var(--primary)] leading-5">
                    05
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[var(--foreground)]">
                      Activate S3 and blockshift
                    </p>
                    <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed">
                      Activate Weedy S3 as soon as Highmore auto attack
                      starts, then drop the ground blocker 2 frames after the
                      push hits. The cue has a bit of leeway, though going too
                      early can leave Highmore slightly off-tile.
                    </p>
                  </div>
                </li>
              </ol>
            </div>

            {/* Right: Visual Cue Reference Screenshots */}
            <div className="lg:col-span-6 p-4 flex flex-col justify-start gap-3 bg-[var(--muted)]/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--foreground)]">
                  Visual Cue Reference
                </span>

                <div
                  role="tablist"
                  aria-label="Visual cue brightness view"
                  className="inline-flex border border-[var(--border)] bg-[var(--background)] divide-x divide-[var(--border)]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={cueView === "unpaused"}
                    onClick={() => setCueView("unpaused")}
                    className={`h-7 px-2.5 text-[11px] font-semibold tracking-wide transition-colors ${cueView === "unpaused"
                      ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)]"
                      }`}
                  >
                    Unpaused
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={cueView === "paused"}
                    onClick={() => setCueView("paused")}
                    className={`h-7 px-2.5 text-[11px] font-semibold tracking-wide transition-colors ${cueView === "paused"
                      ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)]"
                      }`}
                  >
                    Paused
                  </button>
                </div>
              </div>

              <div className="border border-[var(--border)] bg-[var(--background)] overflow-hidden aspect-video">
                <img
                  src={
                    cueView === "paused"
                      ? "/holemore_cue_1.png"
                      : "/holemore_cue_2.png"
                  }
                  alt={
                    cueView === "paused"
                      ? "Holemore visual cue in 0.5x view while paused"
                      : "Holemore visual cue in 0.5x view unpaused"
                  }
                  className="w-full h-full object-cover block"
                />
              </div>

              <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed min-h-[2.25rem]">
                {cueView === "paused"
                  ? "0.5x view (paused): same cue with the darker pause overlay."
                  : "0.5x view (unpaused): line up the tile border with the right edge of Highmore's HP bar."}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* PARAMETER BAR */}
      <section
        aria-label="Calculator parameters"
        className="border border-[var(--border)] bg-[var(--card)]"
      >
        {/* TOP ROW: Difficulty, Mod X, Slow / +SP */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)]">
          {/* Difficulty */}
          <div className="p-3.5 lg:col-span-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                Difficulty
              </span>
              <span className="text-[11px] text-[var(--muted-foreground)] tabular-nums">
                {
                  DIFFICULTY_OPTIONS.find((d) => d.value === difficulty)
                    ?.modifiers
                }
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Difficulty"
              className="grid grid-cols-3 border border-[var(--border)] bg-[var(--background)]"
            >
              {DIFFICULTY_OPTIONS.map((opt, idx) => {
                const selected = difficulty === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => updateDifficulty(opt.value)}
                    className={`h-9 text-xs font-semibold tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)] ${idx > 0 ? "border-l border-[var(--border)]" : ""
                      } ${selected
                        ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                        : "text-[var(--foreground)] hover:bg-[var(--secondary)]"
                      }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weedy Mod X */}
          <div className="p-3.5 lg:col-span-4 space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
              Weedy Mod X
            </span>

            <div
              role="radiogroup"
              aria-label="Weedy Module X level"
              className="grid grid-cols-3 border border-[var(--border)] bg-[var(--background)]"
            >
              {WEEDY_MOD_X_OPTIONS.map((opt, idx) => {
                const selected = weedyModX === opt.level;
                return (
                  <button
                    key={opt.level}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => updateWeedyModX(opt.level)}
                    className={`h-9 text-xs font-semibold tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)] ${idx > 0 ? "border-l border-[var(--border)]" : ""
                      } ${selected
                        ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                        : "text-[var(--foreground)] hover:bg-[var(--secondary)]"
                      }`}
                  >
                    Lv{opt.level}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Initial SP + Reset */}
          <div className="p-3.5 lg:col-span-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="initial-sp-buff-input"
                className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]"
              >
                Initial SP
              </label>
              {isModified && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>

            <div className="relative flex items-center">
              <input
                id="initial-sp-buff-input"
                type="number"
                min={0}
                max={33}
                inputMode="numeric"
                placeholder="0"
                title="Extra initial SP (e.g. +4 SilverAsh Alter or IS3 relics)"
                value={initialSpBuffRaw}
                onChange={(e) => updateInitialSpBuff(e.target.value)}
                className="w-full h-9 pl-3 pr-9 bg-[var(--input)] border border-[var(--border)] text-xs font-semibold text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] tabular-nums focus:outline-none focus:border-[var(--primary)]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 text-[11px] text-[var(--muted-foreground)]"
              >
                +SP
              </span>
            </div>
          </div>
        </div>

        {/* MIDDLE ROW: Active Effects + Other Slow cleanly aligned */}
        <div className="border-t border-[var(--border)] px-3.5 py-3 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)] shrink-0 sm:w-24">
              Effects
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1">
              {EFFECT_OPTIONS.map((eff) => {
                const active = effectStateMap[eff.key];
                return (
                  <button
                    key={eff.key}
                    type="button"
                    role="switch"
                    aria-checked={active}
                    onClick={() => toggleEffect(eff.key)}
                    className={`h-9 px-3 border text-left flex items-center justify-between gap-2 focus-visible:outline-2 focus-visible:outline-[var(--ring)] ${active
                      ? "border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--foreground)]"
                      : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]"
                      }`}
                  >
                    <span className="text-xs font-semibold truncate text-[var(--foreground)]">
                      {eff.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`h-3.5 w-3.5 shrink-0 border flex items-center justify-center ${active
                        ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                        : "border-[var(--border)] bg-[var(--card)]"
                        }`}
                    >
                      {active && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <label
              htmlFor="other-slow-input"
              className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)] shrink-0 sm:w-24"
            >
              Other Slow
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1">
              <div className="relative flex items-center">
                <input
                  id="other-slow-input"
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={otherSlowRaw}
                  onChange={(e) => updateOtherSlow(e.target.value)}
                  aria-invalid={plan.isInvalid}
                  className={`w-full h-9 pl-3 pr-8 bg-[var(--input)] border text-xs font-semibold placeholder:text-[var(--muted-foreground)] tabular-nums focus:outline-none ${plan.isInvalid
                    ? "border-[var(--danger)] text-[var(--danger)]"
                    : "border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)]"
                    }`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 text-[11px] text-[var(--muted-foreground)]"
                >
                  %
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM ROW: Dynamic Auto Atk (`n`) - fixed-width buttons so changing difficulty never jumps or blinks */}
        {!plan.isInvalid && (
          <div className="border-t border-[var(--border)] bg-[var(--muted)]/35 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex items-center justify-between sm:block shrink-0 sm:w-24">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                Auto Atk
              </span>
              {activeSelection !== plan.recommended && (
                <button
                  type="button"
                  onClick={() => setManualSelection(null)}
                  className="sm:hidden text-[11px] text-[var(--primary)] hover:underline"
                >
                  Best: {recommendedLabel}
                </button>
              )}
            </div>

            <div className="flex flex-1 flex-wrap items-center justify-between gap-2.5">
              <div
                role="radiogroup"
                aria-label="Activate on Highmore's auto attack"
                className="inline-flex flex-wrap border border-[var(--border)] bg-[var(--background)] divide-x divide-[var(--border)]"
              >
                {plan.options.map((opt) => {
                  const selected = activeSelection === opt.value;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setManualSelection(opt.value)}
                      className={`h-9 ${opt.value === "block" ? "px-4" : "w-14"} text-xs font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)] inline-flex items-center justify-center gap-1.5 ${selected
                        ? opt.kind === "block"
                          ? "bg-[var(--danger)] text-white"
                          : opt.kind === "pushback" ||
                            opt.kind === "early-deploy"
                            ? "bg-[var(--warning)] text-[#11161c]"
                            : "bg-[var(--primary)] text-[var(--primary-foreground)]"
                        : "text-[var(--foreground)] hover:bg-[var(--secondary)]"
                        }`}
                    >
                      <span>{opt.label}</span>
                      {opt.isRecommended && (
                        <span
                          title="Recommended"
                          aria-label="Recommended"
                          className={`h-1.5 w-1.5 shrink-0 ${selected
                            ? "bg-current"
                            : "bg-[var(--primary)]"
                            }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setManualSelection(null)}
                disabled={activeSelection === plan.recommended}
                className={`hidden sm:inline-flex shrink-0 text-[11px] tabular-nums ${activeSelection === plan.recommended
                  ? "text-[var(--muted-foreground)] cursor-default"
                  : "text-[var(--primary)] hover:underline"
                  }`}
              >
                Best: {recommendedLabel}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* PRIMARY WORKSPACE - Map Stage (left 7 cols) + Outcome & Execution Steps (right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 min-w-0">
          <StageMap
            markers={result.markers}
            highlightedAtk={highlightedAtk}
            onHighlightAtk={setHighlightedAtk}
            isBlockFallback={result.kind === "block"}
          />
        </div>

        <div className="lg:col-span-5 min-w-0 space-y-5">
          {/* Outcome Box - Clean instruction only, no raw telemetry data */}
          <section
            aria-live="polite"
            className={`border ${tone.panel} p-4 sm:p-5 space-y-3`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] border ${tone.badge}`}
              >
                {result.kind === "invalid" || result.kind === "block" ? (
                  <ShieldAlert className="h-3 w-3" />
                ) : result.kind === "pushback" ||
                  result.kind === "early-deploy" ? (
                  <AlertTriangle className="h-3 w-3" />
                ) : null}
                {result.badgeLabel}
              </span>
            </div>

            <div className="space-y-1.5">
              <p
                className={`text-xl sm:text-2xl font-bold tracking-tight leading-snug ${tone.headline}`}
              >
                {result.headline}
              </p>
              <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                {result.summary}
              </p>
            </div>

            {/* Clear SP / Cannon timing warnings */}
            {result.metrics &&
              result.kind !== "block" &&
              result.kind !== "invalid" &&
              (result.metrics.spInsufficientWarning ||
                result.metrics.cannonExpiredWarning) && (
                <div className="space-y-2 pt-1">
                  {result.metrics.spStatus === "too-late" && (
                    <div
                      role="alert"
                      className="border border-[var(--danger)]/70 bg-[var(--danger)]/10 px-3 py-2.5 flex items-start gap-2.5"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--danger)] mt-0.5" />
                      <div className="space-y-0.5 text-[11px] leading-relaxed">
                        <p className="font-bold text-[var(--danger)]">
                          Weedy's skill won't be ready in time
                        </p>
                        <p className="text-[var(--foreground)]">
                          About{" "}
                          <strong>
                            {result.metrics.weedySpShortSec.toFixed(1)}s
                          </strong>{" "}
                          short on SP. Pick a later auto atk, add +SP buffs, or
                          use Block.
                        </p>
                      </div>
                    </div>
                  )}

                  {result.metrics.spStatus === "late-window" && (
                    <div
                      role="alert"
                      className="border border-[var(--warning)]/70 bg-[var(--warning)]/12 px-3 py-2.5 flex items-start gap-2.5"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--warning)] mt-0.5" />
                      <div className="space-y-0.5 text-[11px] leading-relaxed">
                        <p className="font-bold text-[var(--warning)]">
                          Skill charges{" "}
                          {result.metrics.weedySpShortSec.toFixed(1)}s late
                        </p>
                        <p className="text-[var(--foreground)]">
                          Activate S3 while Highmore is still attacking.
                        </p>
                      </div>
                    </div>
                  )}

                  {result.metrics.cannonExpiredWarning && (
                    <div
                      role="alert"
                      className="border border-[var(--warning)]/70 bg-[var(--warning)]/12 px-3 py-2.5 flex items-start gap-2.5"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--warning)] mt-0.5" />
                      <div className="space-y-0.5 text-[11px] leading-relaxed">
                        <p className="font-bold text-[var(--warning)]">
                          Water cannon may expire
                        </p>
                        <p className="text-[var(--foreground)]">
                          Highmore arrives after 20s, so the cannon could
                          disappear before the push.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
          </section>

          {/* Execution Steps */}
          {result.steps.length > 0 && (
            <section className="border border-[var(--border)] bg-[var(--card)]">
              <div className="px-4 py-2.5 border-b border-[var(--border)] bg-[var(--muted)]/50 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--foreground)]">
                  Execution Sequence
                </h2>
                <span className="text-[11px] text-[var(--muted-foreground)] tabular-nums">
                  {result.steps.length} steps
                </span>
              </div>

              <ol className="divide-y divide-[var(--border)]">
                {result.steps.map((step, index) => {
                  const num = String(index + 1).padStart(2, "0");
                  const isLinked =
                    step.atkIndex !== undefined &&
                    highlightedAtk === step.atkIndex;

                  return (
                    <li
                      key={step.id}
                      onMouseEnter={() => {
                        if (step.atkIndex !== undefined) {
                          setHighlightedAtk(step.atkIndex);
                        }
                      }}
                      onMouseLeave={() => {
                        if (step.atkIndex !== undefined) {
                          setHighlightedAtk(null);
                        }
                      }}
                      className={`px-4 py-3 grid grid-cols-[2rem_1fr] gap-x-3 transition-colors ${isLinked ? "bg-[var(--primary)]/10" : ""
                        }`}
                    >
                      <span
                        className={`text-sm font-bold tabular-nums leading-5 ${step.emphasis === "activate"
                          ? "text-[var(--primary)]"
                          : step.emphasis === "pushback"
                            ? "text-[var(--warning)]"
                            : "text-[var(--muted-foreground)]"
                          }`}
                      >
                        {num}
                      </span>
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-xs font-semibold text-[var(--foreground)] leading-relaxed">
                          {step.action}
                        </p>
                        {step.detail && (
                          <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed">
                            {step.detail}
                          </p>
                        )}
                        {step.note && (
                          <p className="text-[11px] text-[var(--warning)] leading-relaxed pt-0.5">
                            {step.note}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>
      </div>

      {/* VIDEO EXAMPLES */}
      <VideoExamples videos={videos} />

      {/* BOTTOM REFERENCE DECK- Collapsible Formulas & Sources + Recommended Matrix */}
      <div className="space-y-3">
        {/* Formulas & Sources */}
        <section className="border border-[var(--border)] bg-[var(--card)]">
          <button
            type="button"
            onClick={toggleFormulasOpen}
            aria-expanded={formulasOpen}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--muted)]/40 transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--foreground)]">
              <Terminal className="h-3.5 w-3.5 text-[var(--primary)]" />
              Modifiers, Formulas &amp; Sources
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--muted-foreground)] transition-transform duration-200 ${formulasOpen ? "rotate-180" : ""
                }`}
            />
          </button>

          {formulasOpen && (
            <div className="border-t border-[var(--border)] p-4 space-y-5">
              {/* Formula vs Valued Formula (with live numbers) */}
              {result.metrics && (
                <div className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Formula Used (30 frames = 1s)
                  </h3>
                  <div className="border border-[var(--border)] overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[11px] tabular-nums">
                      <thead>
                        <tr className="border-b border-[var(--border)] bg-[var(--muted)]/60 text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                          <th className="py-2 px-3">Formula</th>
                          <th className="py-2 px-3">
                            Valued formula
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]/70">
                        <tr>
                          <td className="py-2 px-3 text-[var(--muted-foreground)] whitespace-nowrap">
                            v = 0.25 × D7 × Painful × (1 − slow%)
                          </td>
                          <td className="py-2 px-3 text-[var(--foreground)]">
                            0.25 × {difficulty >= 7 ? "1.15" : "1"} ×{" "}
                            {painfulHappiness ? "0.85" : "1"} ×{" "}
                            {(1 - conditions.otherSlow / 100).toFixed(2)} ={" "}
                            <strong className="text-[var(--primary)]">
                              {result.metrics.speed.toFixed(4)} tiles/s
                            </strong>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 text-[var(--muted-foreground)] whitespace-nowrap">
                            S = 100 + D9 + Caerula Arbor
                          </td>
                          <td className="py-2 px-3 text-[var(--foreground)]">
                            100 + {difficulty >= 9 ? "15" : "0"} +{" "}
                            {caerulaArbor ? "15" : "0"} ={" "}
                            <strong className="text-[var(--primary)]">
                              {result.metrics.aspd} ASPD
                            </strong>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 text-[var(--muted-foreground)] whitespace-nowrap">
                            I = round(15000 / S)
                          </td>
                          <td className="py-2 px-3 text-[var(--foreground)]">
                            round(15000 / {result.metrics.aspd}) ={" "}
                            <strong className="text-[var(--primary)]">
                              {result.metrics.attackCycleFrames} frames
                            </strong>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 text-[var(--muted-foreground)] whitespace-nowrap">
                            g = I − A
                          </td>
                          <td className="py-2 px-3 text-[var(--foreground)]">
                            {result.metrics.attackCycleFrames} −{" "}
                            {result.metrics.standingFrames} ={" "}
                            <strong className="text-[var(--primary)]">
                              {result.metrics.walkFrames} walk frames
                            </strong>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 text-[var(--muted-foreground)] whitespace-nowrap">
                            D = walk frames × 0.2875 / 30
                          </td>
                          <td className="py-2 px-3 text-[var(--foreground)]">
                            {caerulaArbor ? "126" : "114"} × 0.2875 / 30 ={" "}
                            <strong className="text-[var(--primary)]">
                              {result.metrics.cueDistanceTiles.toFixed(4)} tiles
                            </strong>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 text-[var(--muted-foreground)] whitespace-nowrap">
                            W = (D × 30 / v) − 30 − (n − 1) × g
                          </td>
                          <td className="py-2 px-3 text-[var(--foreground)]">
                            {activeSelection === "block" ? (
                              <span className="text-[var(--muted-foreground)]">
                                Bypassed in Block mode (hold Highmore on D10)
                              </span>
                            ) : (
                              <>
                                ({result.metrics.cueDistanceTiles.toFixed(4)} ×
                                30 / {result.metrics.speed.toFixed(4)}) − 30 − (
                                {activeSelection} − 1) ×{" "}
                                {result.metrics.walkFrames} ={" "}
                                <strong className="text-[var(--primary)]">
                                  {Math.round(result.metrics.waitFramesRaw)}{" "}
                                  frames (
                                  {result.metrics.waitSecondsRaw.toFixed(1)}s)
                                </strong>
                              </>
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 text-[var(--muted-foreground)] whitespace-nowrap">
                            Weedy S3 Ready (Mod X Lv{weedyModX})
                          </td>
                          <td className="py-2 px-3 text-[var(--foreground)]">
                            {WEEDY_S3_INITIAL_SP}
                            {conditions.initialSpBuff > 0
                              ? ` + ${conditions.initialSpBuff}`
                              : ""}{" "}
                            / {WEEDY_S3_MAX_SP} SP, +1/s + 1/
                            {getWeedyModXSpec(weedyModX).intervalSec}s cannon ={" "}
                            <strong className="text-[var(--primary)]">
                              {result.metrics.weedyChargeSec.toFixed(1)}s
                            </strong>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Terms, Description & Sources */}
              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Terms &amp; Sources
                </h3>
                <div className="border border-[var(--border)] overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px] leading-relaxed">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--muted)]/60 text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                        <th className="py-2 px-3 whitespace-nowrap">Term</th>
                        <th className="py-2 px-3">Description</th>
                        <th className="py-2 px-3 whitespace-nowrap">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]/70">
                      <tr>
                        <td className="py-2.5 px-3 font-semibold text-[var(--foreground)] whitespace-nowrap align-top">
                          Wait (W)
                        </td>
                        <td className="py-2.5 px-3 text-[var(--foreground)] align-top max-w-md whitespace-normal">
                          Wait frames after the visual cue (30 frames equals 1
                          second). Takes total walk frames from the cue to D10,
                          then subtracts the walk frames after deploying Weedy.
                        </td>
                        <td className="py-2.5 px-3 text-[var(--muted-foreground)] whitespace-nowrap align-top">
                          <a
                            href="https://space.bilibili.com/290706680"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                          >
                            Vaporvenus
                          </a>
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-3 font-semibold text-[var(--foreground)] whitespace-nowrap align-top">
                          Cue Distance (D)
                        </td>
                        <td className="py-2.5 px-3 text-[var(--foreground)] align-top max-w-md whitespace-normal space-y-1">
                          <p>
                            Fixed map distance from Highmore's health bar cue to
                            the middle of D10.
                          </p>
                          <p className="text-[var(--muted-foreground)]">
                            Normal is 1.0925 tiles (114 walk frames). With
                            Caerula Arbor it is 1.2075 tiles (126 walk frames:
                            6f wait, 30f landing, and 30×3f walking).
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-[var(--muted-foreground)] whitespace-nowrap align-top">
                          <a
                            href="https://space.bilibili.com/290706680"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                          >
                            Vaporvenus
                          </a>
                          {" · "}
                          <a
                            href="https://www.youtube.com/@zagan_ch"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                          >
                            Zagan
                          </a>
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-3 font-semibold text-[var(--foreground)] whitespace-nowrap align-top">
                          Movement Speed (v)
                        </td>
                        <td className="py-2.5 px-3 text-[var(--foreground)] align-top max-w-md whitespace-normal space-y-1">
                          <p>
                            In Arknights, 1.0 movement speed equals 0.5 tiles
                            per second (shown as tiles/2s on the wiki), so
                            Highmore's 0.5 speed is 0.25 tiles per second.
                          </p>
                          <p className="text-[var(--muted-foreground)]">
                            Multiplied by 1.15 from D7 (0.2875), by 0.85 with
                            Painful Happiness, and reduced by any other slow
                            percentage.
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-[var(--muted-foreground)] whitespace-nowrap align-top space-y-0.5">
                          <div>
                            <a
                              href="https://arknights.wiki.gg/wiki/Paranoia_Illusion"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                            >
                              Paranoia Illusion
                            </a>
                            {" · "}
                          </div>
                          <div>
                            <a
                              href="https://arknights.wiki.gg/wiki/Attribute/Movement_speed"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                            >
                              Movement speed
                            </a>
                            {" · "}
                            <a
                              href="https://arknights.wiki.gg/wiki/Painful_Happiness"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                            >
                              Painful Happiness
                            </a>
                          </div>
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-3 font-semibold text-[var(--foreground)] whitespace-nowrap align-top">
                          Landing Walk (30)
                        </td>
                        <td className="py-2.5 px-3 text-[var(--foreground)] align-top max-w-md whitespace-normal">
                          1 second (30 frames) that Highmore walks while Weedy
                          lands before starting the first auto attack.
                        </td>
                        <td className="py-2.5 px-3 text-[var(--muted-foreground)] whitespace-nowrap align-top">
                          <a
                            href="https://space.bilibili.com/290706680"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                          >
                            Vaporvenus
                          </a>
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-3 font-semibold text-[var(--foreground)] whitespace-nowrap align-top">
                          Attack Cycle (I)
                        </td>
                        <td className="py-2.5 px-3 text-[var(--foreground)] align-top max-w-md whitespace-normal space-y-1">
                          <p>
                            Full frames from one attack start to the next,
                            rounded from 15000 divided by ASPD (15000 comes from
                            Highmore's 5 second base interval x 30 fps x 100
                            base ASPD).
                          </p>
                          <p className="text-[var(--muted-foreground)]">
                            Base 100 ASPD gets +15 from D9 and +15 from Caerula
                            Arbor, giving 130 frames at D9+ or 115 frames with
                            Caerula Arbor.
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-[var(--muted-foreground)] whitespace-nowrap align-top space-y-0.5">
                          <div>
                            <a
                              href="https://arknights.wiki.gg/wiki/Attribute/Attack_interval"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                            >
                              Attack interval
                            </a>
                            {" · "}
                          </div>
                          <div>
                            <a
                              href="https://arknights.wiki.gg/wiki/Paranoia_Illusion"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                            >
                              Paranoia Illusion
                            </a>
                          </div>
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-3 font-semibold text-[var(--foreground)] whitespace-nowrap align-top">
                          Attack Frames (A) &amp; Walk (g)
                        </td>
                        <td className="py-2.5 px-3 text-[var(--foreground)] align-top max-w-md whitespace-normal space-y-1">
                          <p>
                            Highmore stands still attacking for 88 frames
                            normally, 85 frames with Caerula Arbor, or 40 frames
                            when Paralysis cancels the attack.
                          </p>
                          <p className="text-[var(--muted-foreground)]">
                            Walk frames between attacks (g) is the remaining
                            cycle (I minus A): 42f normal D9+, 30f with Arbor,
                            90f with Paralysis Cancels, or 75f with both.
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-[var(--muted-foreground)] whitespace-nowrap align-top">
                          <a
                            href="https://space.bilibili.com/290706680"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                          >
                            Vaporvenus
                          </a>
                          {" · "}
                          <a
                            href="https://www.youtube.com/@zagan_ch"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                          >
                            Zagan
                          </a>
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-3 font-semibold text-[var(--foreground)] whitespace-nowrap align-top">
                          Weedy S3M3 · Mod X
                        </td>
                        <td className="py-2.5 px-3 text-[var(--foreground)] align-top max-w-md whitespace-normal space-y-1">
                          <p>
                            Starts at 20 out of 33 SP with +1 SP per second
                            natural regen, plus extra SP from an adjacent water
                            cannon (every 3s at Lv1, 2.5s at Lv2, or 2s at Lv3).
                          </p>
                          <p className="text-[var(--muted-foreground)]">
                            Reaches 33 SP in 10s (Lv1 and Lv2) or 9s (Lv3)
                            before Initial SP buffs. The water cannon lasts 20s.
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-[var(--muted-foreground)] whitespace-nowrap align-top">
                          <a
                            href="https://arknights.wiki.gg/wiki/Weedy"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2 hover:text-[var(--primary)] transition-colors"
                          >
                            Weedy
                          </a>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Recommended Timings Quick Reference */}
        <section className="border border-[var(--border)] bg-[var(--card)]">
          <button
            type="button"
            onClick={toggleMatrixOpen}
            aria-expanded={matrixOpen}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--muted)]/40 transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--foreground)]">
              <Table2 className="h-3.5 w-3.5 text-[var(--primary)]" />
              Recommended Timings by Effect (
              {DIFFICULTY_OPTIONS.find((d) => d.value === difficulty)?.label}
              {otherSlow !== 0 ? ` · ${otherSlow}% slow` : ""})
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--muted-foreground)] transition-transform duration-200 ${matrixOpen ? "rotate-180" : ""
                }`}
            />
          </button>

          {matrixOpen && (
            <div className="border-t border-[var(--border)] overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11px] tabular-nums">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--muted)]/60 text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                    <th className="py-2 px-3">Arbor</th>
                    <th className="py-2 px-3">Painful</th>
                    <th className="py-2 px-3">Paralysis</th>
                    <th className="py-2 px-3 text-center">Rec n</th>
                    <th className="py-2 px-3">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]/70">
                  {recommendedMatrix.map(
                    ({ conditions: rowCond, recommended, result: rowRes }) => {
                      const isCurrent =
                        rowCond.caerulaArbor === caerulaArbor &&
                        rowCond.painfulHappiness === painfulHappiness &&
                        rowCond.paralysisCancels === paralysisCancels;

                      const statusColor =
                        rowRes.kind === "deploy-cue" ||
                          rowRes.kind === "wait-deploy"
                          ? "text-[var(--primary)]"
                          : rowRes.kind === "early-deploy" ||
                            rowRes.kind === "pushback"
                            ? "text-[var(--warning)]"
                            : "text-[var(--muted-foreground)]";

                      return (
                        <tr
                          key={`${Number(rowCond.caerulaArbor)}-${Number(rowCond.painfulHappiness)}-${Number(rowCond.paralysisCancels)}`}
                          onClick={() => applyMatrixRow(rowCond)}
                          className={`cursor-pointer transition-colors ${isCurrent
                            ? "bg-[var(--primary)]/14 font-semibold"
                            : "hover:bg-[var(--muted)]/50"
                            }`}
                        >
                          <td className="py-2 px-3">
                            {rowCond.caerulaArbor ? "Yes" : "-"}
                          </td>
                          <td className="py-2 px-3">
                            {rowCond.painfulHappiness ? "Yes" : "-"}
                          </td>
                          <td className="py-2 px-3">
                            {rowCond.paralysisCancels ? "Yes" : "-"}
                          </td>
                          <td className="py-2 px-3 text-center font-bold">
                            {recommended === "block"
                              ? "Block"
                              : `${recommended}`}
                          </td>
                          <td className={`py-2 px-3 ${statusColor}`}>
                            {rowRes.headline}
                          </td>
                        </tr>
                      );
                    },
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
