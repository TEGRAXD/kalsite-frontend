export type DifficultyTier = 0 | 7 | 18;
export type AutoAtkCount = 1 | 2 | 3 | 4 | 5 | 6;
export type AutoAtkSelection = AutoAtkCount | "block";
export type WeedyModXLevel = 1 | 2 | 3;

export interface WeedyBaseConditions {
  difficulty: DifficultyTier;
  weedyModX: WeedyModXLevel;
  initialSpBuff: number;
  caerulaArbor: boolean;
  painfulHappiness: boolean;
  paralysisCancels: boolean;
  otherSlow: number;
}

export interface WeedyCalcInput extends WeedyBaseConditions {
  autoAtk: AutoAtkCount;
}

export type OutcomeKind =
  | "invalid"
  | "deploy-cue"
  | "early-deploy"
  | "wait-deploy"
  | "pushback"
  | "block";

export interface ExecutionStep {
  id: string;
  action: string;
  detail?: string;
  note?: string;
  emphasis?: "cue" | "wait" | "pushback" | "activate" | "blockshift" | "normal";
  /** Auto-attack index (1..n) associated with this step, if any. */
  atkIndex?: number;
}

export interface MarkerPoint {
  atk: number;
  /** Offset in tiles from the middle of D10 (positive = below middle, negative = past middle toward hole). */
  offsetTiles: number;
  isActivation: boolean;
  isPushback?: boolean;
}

/**
 * Weedy E2 S3M3 + Module X (PUS-X, Custom Bionic Seadragon):
 * - S3M3 Initial SP: 20, Max SP: 33 (13 SP needed), natural regen: +1 SP/s.
 * - Talent 2 (adjacent Water Cannon within 4 tiles):
 *   - Mod X Lv1 (or no module): +1 SP every 3.0 s  -> ticks at 3, 6, 9 s    -> 33 SP at 10.0 s
 *   - Mod X Lv2:                +1 SP every 2.5 s  -> ticks at 2.5, 5, 7.5, 10 s -> 33 SP at 10.0 s
 *   - Mod X Lv3:                +1 SP every 2.0 s  -> ticks at 2, 4, 6, 8 s -> 33 SP at 9.0 s
 */
export const WEEDY_S3_INITIAL_SP = 20;
export const WEEDY_S3_MAX_SP = 33;
export const WEEDY_CANNON_DURATION_SEC = 20;
/** Allow early deploy up to 6 frames (~0.20 s) before the cue without turning pushback cases into early deploy. */
export const EARLY_DEPLOY_MAX_FRAMES = 6.5;

export const WEEDY_MOD_X_OPTIONS: ReadonlyArray<{
  level: WeedyModXLevel;
  label: string;
  intervalSec: number;
  chargeSec: number;
  detail: string;
}> = [
    {
      level: 1,
      label: "Mod X Lv1",
      intervalSec: 3,
      chargeSec: 10,
      detail: "+1 SP / 3s · 10.0s ready",
    },
    {
      level: 2,
      label: "Mod X Lv2",
      intervalSec: 2.5,
      chargeSec: 10,
      detail: "+1 SP / 2.5s · 10.0s ready",
    },
    {
      level: 3,
      label: "Mod X Lv3",
      intervalSec: 2,
      chargeSec: 9,
      detail: "+1 SP / 2s · 9.0s ready",
    },
  ];

export function getWeedyModXSpec(level: WeedyModXLevel) {
  return (
    WEEDY_MOD_X_OPTIONS.find((opt) => opt.level === level) ??
    WEEDY_MOD_X_OPTIONS[0]!
  );
}

export function calculateWeedyChargeTimeSec(
  intervalSec: number,
  initialSp = WEEDY_S3_INITIAL_SP,
  maxSp = WEEDY_S3_MAX_SP,
): number {
  const needed = Math.max(0, maxSp - initialSp);
  let best = needed;
  for (let k = 0; k <= needed; k++) {
    const t = Math.max(k * intervalSec, needed - k);
    if (t < best) best = t;
  }
  return best;
}

export type SpReadinessStatus = "in-time" | "late-window" | "too-late";

export interface WeedyCalcMetrics {
  speed: number; // v (tiles/s)
  speedPerFrame: number; // sf (tiles/frame)
  aspd: number; // S
  attackCycleFrames: number; // I
  standingFrames: number; // A
  walkFrames: number; // g
  walkTilesPerCycle: number; // s
  cueDistanceTiles: number; // D
  waitFramesRaw: number; // W (can be negative)
  waitSecondsRaw: number; // W / 30
  skillTimeAfterDeploySec: number; // end (s)
  attackWindowEndSec: number; // end + A / 30 (s)
  weedyModX: WeedyModXLevel;
  weedyChargeSec: number; // exact time to hit 33 SP for selected Mod X
  weedySpAtActivation: number; // SP reached at `end`
  weedySpShortSec: number; // seconds short of `weedyChargeSec` (0 if ready)
  spStatus: SpReadinessStatus;
  spInsufficientWarning: boolean; // end < weedyChargeSec
  cannonExpiredWarning: boolean; // end > 20.0 s
  pushbackEndOffsetTiles: number; // 0.25 - g * v / 30
}

export interface WeedyCalcResult {
  kind: OutcomeKind;
  badgeLabel: string;
  headline: string;
  summary: string;
  steps: ExecutionStep[];
  markers: MarkerPoint[];
  metrics: WeedyCalcMetrics | null;
  formulaSummary: string;
}

export interface DynamicAutoAtkOption {
  value: AutoAtkSelection;
  label: string;
  hint: string;
  kind: OutcomeKind;
  spStatus: SpReadinessStatus;
  spInsufficientWarning: boolean;
  cannonExpiredWarning: boolean;
  isRecommended: boolean;
  result: WeedyCalcResult;
}

export interface DynamicAutoAtkPlan {
  options: DynamicAutoAtkOption[];
  recommended: AutoAtkSelection;
  isInvalid: boolean;
}

export const DIFFICULTY_OPTIONS: ReadonlyArray<{
  value: DifficultyTier;
  label: string;
  modifiers: string;
}> = [
    { value: 0, label: "D0-6", modifiers: "Base stats" },
    { value: 7, label: "D7-8", modifiers: "+15% MVSPD" },
    { value: 18, label: "D9-18", modifiers: "+15% MVSPD · +15 ASPD" },
  ];

export const AUTO_ATK_OPTIONS: readonly AutoAtkCount[] = [1, 2, 3, 4, 5, 6];

export const DEFAULT_CONDITIONS: WeedyBaseConditions = {
  difficulty: 18,
  weedyModX: 1,
  initialSpBuff: 0,
  caerulaArbor: false,
  painfulHappiness: false,
  paralysisCancels: false,
  otherSlow: 0,
};

export function formatOrdinal(k: number): string {
  const mod100 = k % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${k}th`;
  switch (k % 10) {
    case 1:
      return `${k}st`;
    case 2:
      return `${k}nd`;
    case 3:
      return `${k}rd`;
    default:
      return `${k}th`;
  }
}

export function describeTileOffset(offset: number): string {
  if (Math.abs(offset) < 0.005) return "on the middle";
  return `${Math.abs(offset).toFixed(2)} tiles ${offset > 0 ? "below" : "past"} the middle`;
}

export function calculateWeedySpAt(
  elapsedSeconds: number,
  modXLevel: WeedyModXLevel = 1,
  initialSpBuff = 0,
): number {
  const t = Math.max(0, elapsedSeconds);
  const { intervalSec } = getWeedyModXSpec(modXLevel);
  const cannonTicks = Math.floor((t + 1e-9) / intervalSec);
  const startSp = Math.max(0, WEEDY_S3_INITIAL_SP + initialSpBuff);
  return Math.min(WEEDY_S3_MAX_SP, startSp + t + cannonTicks);
}

function buildBlockMethodSteps(
  weedyModX: WeedyModXLevel,
  initialSpBuff = 0,
): ExecutionStep[] {
  const modSpec = getWeedyModXSpec(weedyModX);
  const startSp = Math.max(0, WEEDY_S3_INITIAL_SP + initialSpBuff);
  const chargeSec = calculateWeedyChargeTimeSec(
    modSpec.intervalSec,
    startSp,
    WEEDY_S3_MAX_SP,
  );
  return [
    {
      id: "block-1",
      action: "Deploy Weedy, the water cannon, and a blocker on D10.",
      detail: "Weedy on B9 facing left; Water Cannon on B10 facing up.",
      emphasis: "normal",
    },
    {
      id: "block-2",
      action: "Wait until Weedy's skill is ready.",
      detail: `${chargeSec.toFixed(1)} s for E2 S3M3 ${modSpec.label} (+1 SP/${modSpec.intervalSec}s cannon adjacent${initialSpBuff > 0 ? `, +${initialSpBuff} initial SP` : ""}).`,
      emphasis: "wait",
    },
    {
      id: "block-3",
      action: "Retreat the blocker after Highmore makes a basic attack.",
      detail: "Releases Highmore cleanly into the push window.",
      emphasis: "cue",
    },
    {
      id: "block-4",
      action: "On the next attack, activate the skill and blockshift.",
      detail:
        "2 frames after the push hits, so Highmore falls into E10.",
      emphasis: "activate",
    },
  ];
}

export function buildBlockMethodResult(
  conditions: WeedyBaseConditions,
): WeedyCalcResult {
  const sample = calculateWeedyTiming({ ...conditions, autoAtk: 6 });
  if (sample.kind === "invalid") return sample;

  return {
    kind: "block",
    badgeLabel: "BLOCK",
    headline: "Block Highmore on D10",
    summary: "Block until Weedy's skill is ready, then retreat, let Highmore auto-attack once, and push.",
    steps: buildBlockMethodSteps(conditions.weedyModX, conditions.initialSpBuff),
    markers: [],
    metrics: sample.metrics,
    formulaSummary: sample.formulaSummary,
  };
}

export function calculateWeedyTiming(input: WeedyCalcInput): WeedyCalcResult {
  const {
    difficulty,
    weedyModX,
    autoAtk: n,
    caerulaArbor: tree,
    painfulHappiness: pain,
    paralysisCancels: paralysis,
  } = input;

  const initialSpBuff = Number.isFinite(input.initialSpBuff)
    ? Math.max(0, input.initialSpBuff)
    : 0;
  const modSpec = getWeedyModXSpec(weedyModX);
  const startSp = WEEDY_S3_INITIAL_SP + initialSpBuff;
  const weedyChargeSec = calculateWeedyChargeTimeSec(
    modSpec.intervalSec,
    startSp,
    WEEDY_S3_MAX_SP,
  );

  const otherSlow = Number.isFinite(input.otherSlow) ? input.otherSlow : 0;

  if (otherSlow >= 100) {
    return {
      kind: "invalid",
      badgeLabel: "INVALID INPUT",
      headline: "Check the slow %",
      summary: "Other movement speed slow must be below 100%.",
      steps: [],
      markers: [],
      metrics: null,
      formulaSummary: "",
    };
  }

  const speed =
    0.25 *
    (difficulty >= 7 ? 1.15 : 1) *
    (pain ? 0.85 : 1) *
    (1 - otherSlow / 100);
  const speedPerFrame = speed / 30;

  // Paralysis cancels the attack animation at 40f without reducing ASPD;
  // full attack cycle stays 15000 / S (130f at D9+, 115f with Caerula Arbor).
  const aspd = 100 + (difficulty >= 9 ? 15 : 0) + (tree ? 15 : 0);
  const attackCycleFrames = Math.round(15000 / aspd);
  const standingFrames = paralysis ? 40 : attackCycleFrames <= 115 ? 85 : 88;
  const walkFrames = attackCycleFrames - standingFrames;
  const walkTilesPerCycle = walkFrames * speedPerFrame;

  const cueDistanceTiles = ((tree ? 126 : 114) * 0.2875) / 30;
  const waitFramesRaw =
    cueDistanceTiles / speedPerFrame - 30 - (n - 1) * walkFrames;
  const waitSecondsRaw = waitFramesRaw / 30;
  const skillTimeAfterDeploySec = (30 + (n - 1) * attackCycleFrames) / 30;
  const attackWindowEndSec = skillTimeAfterDeploySec + standingFrames / 30;
  const weedySpAtActivation = calculateWeedySpAt(
    skillTimeAfterDeploySec,
    weedyModX,
    initialSpBuff,
  );
  const weedySpShortSec = Math.max(
    0,
    weedyChargeSec - skillTimeAfterDeploySec,
  );
  const spStatus: SpReadinessStatus =
    skillTimeAfterDeploySec >= weedyChargeSec - 1e-6
      ? "in-time"
      : attackWindowEndSec >= weedyChargeSec - 1e-6
        ? "late-window"
        : "too-late";
  const spInsufficientWarning = spStatus !== "in-time";
  const cannonExpiredWarning =
    skillTimeAfterDeploySec > WEEDY_CANNON_DURATION_SEC;
  const pushbackEndOffsetTiles = 0.25 - walkTilesPerCycle;

  const posAtAtk = (k: number) =>
    cueDistanceTiles - (30 + (k - 1) * walkFrames) * speedPerFrame;

  const metrics: WeedyCalcMetrics = {
    speed,
    speedPerFrame,
    aspd,
    attackCycleFrames,
    standingFrames,
    walkFrames,
    walkTilesPerCycle,
    cueDistanceTiles,
    waitFramesRaw,
    waitSecondsRaw,
    skillTimeAfterDeploySec,
    attackWindowEndSec,
    weedyModX,
    weedyChargeSec,
    weedySpAtActivation,
    weedySpShortSec,
    spStatus,
    spInsufficientWarning,
    cannonExpiredWarning,
    pushbackEndOffsetTiles,
  };

  const spSummaryTag =
    spStatus === "in-time"
      ? "In time"
      : spStatus === "late-window"
        ? `Late ${weedySpShortSec.toFixed(1)} s (still attacking until ${attackWindowEndSec.toFixed(1)} s)`
        : `TOO LATE by ${weedySpShortSec.toFixed(1)} s`;

  const formulaSummary = [
    `v = ${speed.toFixed(4)} tiles/s   S = ${aspd}   I = ${attackCycleFrames} f   A = ${standingFrames} f   g = ${walkFrames} f`,
    `W = ${cueDistanceTiles.toFixed(4)} × 30 / ${speed.toFixed(4)} − 30 − ${n - 1} × ${walkFrames} = ${waitFramesRaw.toFixed(1)} frames (${waitSecondsRaw.toFixed(2)} s)`,
    `Skill at ${skillTimeAfterDeploySec.toFixed(2)} s · E2 S3M3 ${modSpec.label}: ${weedySpAtActivation.toFixed(1)}/${WEEDY_S3_MAX_SP} SP (ready at ${weedyChargeSec.toFixed(1)} s · ${spSummaryTag})`,
  ].join("\n");

  const cueStep: ExecutionStep = {
    id: "cue",
    action: "Watch for the cue: Highmore's health bar reaches the mark.",
    emphasis: "cue",
  };

  const deployStep: ExecutionStep = {
    id: "deploy",
    action: "Deploy Weedy and the water cannon next to each other.",
    detail: "Weedy on B9 facing left; Water Cannon on B10 facing up.",
    emphasis: "normal",
  };

  const makeWaitStep = (frames: number): ExecutionStep | null => {
    if (frames <= 1.5) return null;
    return {
      id: "wait",
      action: `Wait ${(frames / 30).toFixed(1)} s (${Math.round(frames)} frames).`,
      detail: "Count only while Highmore is walking.",
      emphasis: "wait",
    };
  };

  const makeCountStep = (k: number, suffix: string): ExecutionStep | null => {
    if (k <= 0) return null;
    return {
      id: `count-${suffix}`,
      action: `Let Highmore auto atk ${k === 1 ? "once" : `${k} times`}.`,
      detail: "Do nothing.",
      emphasis: "normal",
    };
  };

  const makeSkillStep = (endOffset?: number): ExecutionStep => {
    const parts: string[] = [];
    let note: string | undefined;
    if (endOffset !== undefined) {
      parts.push(`Highmore should be ${describeTileOffset(endOffset)}.`);
    }
    parts.push(
      `About ${skillTimeAfterDeploySec.toFixed(1)}s after deploying.`,
    );
    if (spStatus === "late-window") {
      parts.push(`S3 charges ${weedySpShortSec.toFixed(1)}s late.`);
      note = "Still works if fired while Highmore is attacking.";
    } else if (spStatus === "too-late") {
      parts.push(
        `S3 won't be ready in time (~${weedySpShortSec.toFixed(1)}s short without extra SP).`,
      );
    }
    if (cannonExpiredWarning) {
      parts.push("The water cannon (20s) may be gone.");
    }
    return {
      id: "skill",
      action: `As Highmore's ${formatOrdinal(n)} auto atk starts, activate the skill.`,
      detail: parts.join(" "),
      note,
      emphasis: "activate",
      atkIndex: n,
    };
  };

  const finishStep: ExecutionStep = {
    id: "finish",
    action: "When the push hits, blockshift with a spare operator.",
    detail: "2 frames after the hit, so Highmore falls into E10.",
    emphasis: "blockshift",
  };

  const markers: MarkerPoint[] = [];
  const steps: ExecutionStep[] = [];

  // Branch 1: Direct deploy, early deploy before cue (up to 6 frames), or wait-then-deploy
  if (waitFramesRaw >= -EARLY_DEPLOY_MAX_FRAMES) {
    const needsWait = waitFramesRaw > 1.5;
    const needsEarlyDeploy = waitFramesRaw < -0.5;

    if (needsEarlyDeploy) {
      const earlyFrames = Math.round(-waitFramesRaw);
      const earlySec = (-waitFramesRaw / 30).toFixed(2);
      const frameWord = earlyFrames === 1 ? "frame" : "frames";

      steps.push({
        id: "early-deploy",
        action: `Deploy Weedy and the water cannon ${earlyFrames} ${frameWord} (~${earlySec}s) before the cue.`,
        detail: `Weedy on B9 facing left; Water Cannon on B10 facing up. Deploying on the cue leaves Highmore ${earlyFrames}f past.`,
        emphasis: "wait",
      });
      const countStep = makeCountStep(n - 1, "main");
      if (countStep) steps.push(countStep);
      steps.push(makeSkillStep());
      steps.push(finishStep);

      for (let k = 1; k <= n; k++) {
        markers.push({
          atk: k,
          offsetTiles: posAtAtk(k) - waitFramesRaw * speedPerFrame,
          isActivation: k === n,
        });
      }

      return {
        kind: "early-deploy",
        badgeLabel: "EARLY DEPLOY",
        headline: `Deploy ${earlyFrames} ${frameWord} before the cue`,
        summary: `Deploy ~${earlySec}s before the mark, then activate on Highmore's ${formatOrdinal(n)} auto atk.`,
        steps,
        markers,
        metrics,
        formulaSummary,
      };
    }

    const w = Math.max(0, waitFramesRaw);
    const headline = needsWait
      ? `Wait ${(w / 30).toFixed(1)}s, then deploy`
      : "Deploy at the cue";
    const summary = `Activate on Highmore's ${formatOrdinal(n)} auto atk.`;

    steps.push(cueStep);
    const waitStep = makeWaitStep(w);
    if (waitStep) steps.push(waitStep);
    steps.push(deployStep);
    const countStep = makeCountStep(n - 1, "main");
    if (countStep) steps.push(countStep);
    steps.push(makeSkillStep());
    steps.push(finishStep);

    for (let k = 1; k <= n; k++) {
      markers.push({
        atk: k,
        offsetTiles: posAtAtk(k) - w * speedPerFrame,
        isActivation: k === n,
      });
    }

    return {
      kind: needsWait ? "wait-deploy" : "deploy-cue",
      badgeLabel: needsWait ? "TIMED WAIT" : "DEPLOY ON CUE",
      headline,
      summary,
      steps,
      markers,
      metrics,
      formulaSummary,
    };
  }

  // Branch 2: Pushback blockshift(s)
  let firstPushbackAtk = 0;
  let pushbackCount = 0;
  let waitBeforeDeployFrames = 0;

  if (
    n > 1 &&
    posAtAtk(n - 1) > 0.005 &&
    Math.abs(pushbackEndOffsetTiles) <= 0.1
  ) {
    firstPushbackAtk = n - 1;
    pushbackCount = 1;
    waitBeforeDeployFrames =
      posAtAtk(firstPushbackAtk) < 0.25
        ? 0
        : (posAtAtk(firstPushbackAtk) - 0.15) / speedPerFrame;
  }

  if (!firstPushbackAtk && walkTilesPerCycle < 0.25) {
    for (let k = 1; k < n; k++) {
      const pk = posAtAtk(k);
      if (pk > 0.005 && pk < 0.25) {
        firstPushbackAtk = k;
        pushbackCount = n - k;
        break;
      }
    }
  }

  const pastText = `${Math.round(-waitFramesRaw)} frames (${(-waitFramesRaw / 30).toFixed(2)} s)`;

  if (firstPushbackAtk > 0) {
    const headline = `${pushbackCount} pushback blockshift${pushbackCount > 1 ? "s" : ""}`;
    const summary = `Without it Highmore would be ${pastText} past. Activate on Highmore's ${formatOrdinal(n)} auto atk.`;

    steps.push(cueStep);
    const waitStep = makeWaitStep(waitBeforeDeployFrames);
    if (waitStep) steps.push(waitStep);
    steps.push(deployStep);

    const beforeCount = makeCountStep(firstPushbackAtk - 1, "before");
    if (beforeCount) steps.push(beforeCount);

    for (let k = firstPushbackAtk; k < firstPushbackAtk + pushbackCount; k++) {
      steps.push({
        id: `pushback-${k}`,
        action: `Pushback ${k - firstPushbackAtk + 1}: during Highmore's ${formatOrdinal(k)} auto atk, deploy an operator on D10, then retreat it.`,
        detail:
          "Highmore must be a little below the middle. It moves Highmore back to 0.25 below.",
        emphasis: "pushback",
        atkIndex: k,
      });
    }

    const afterCount = makeCountStep(
      n - firstPushbackAtk - pushbackCount,
      "after",
    );
    if (afterCount) steps.push(afterCount);

    steps.push(makeSkillStep(pushbackEndOffsetTiles));
    steps.push(finishStep);

    for (let k = 1; k <= n; k++) {
      const offsetTiles =
        k <= firstPushbackAtk
          ? posAtAtk(k) - waitBeforeDeployFrames * speedPerFrame
          : k <= firstPushbackAtk + pushbackCount
            ? 0.25 - walkTilesPerCycle
            : 0.25 -
            walkTilesPerCycle -
            (k - firstPushbackAtk - pushbackCount) * walkTilesPerCycle;
      markers.push({
        atk: k,
        offsetTiles,
        isActivation: k === n,
        isPushback:
          k >= firstPushbackAtk && k < firstPushbackAtk + pushbackCount,
      });
    }

    return {
      kind: "pushback",
      badgeLabel: "PUSHBACK REQUIRED",
      headline,
      summary,
      steps,
      markers,
      metrics,
      formulaSummary,
    };
  }

  // Branch 3: Block Highmore instead
  return {
    kind: "block",
    badgeLabel: "BLOCK METHOD",
    headline: "Hold Highmore on D10",
    summary: "Block until Weedy's skill is ready, then release and push.",
    steps: buildBlockMethodSteps(weedyModX, initialSpBuff),
    markers: [],
    metrics,
    formulaSummary,
  };
}

/**
 * Computes the dynamic set of sensible auto-atk (`n`) options and picks the
 * recommended choice for the active difficulty, effects, and slow %.
 *
 * Filters out impossible/absurdly negative `n` values and collapses fallback
 * onto a single clean "Block" option.
 */
export function getDynamicAutoAtkPlan(
  conditions: WeedyBaseConditions,
): DynamicAutoAtkPlan {
  const firstCheck = calculateWeedyTiming({ ...conditions, autoAtk: 1 });
  if (firstCheck.kind === "invalid") {
    return {
      options: [],
      recommended: "block",
      isInvalid: true,
    };
  }

  const evaluated = AUTO_ATK_OPTIONS.map((n) => ({
    n,
    result: calculateWeedyTiming({ ...conditions, autoAtk: n }),
  }));

  const isDirectKind = (kind: OutcomeKind) =>
    kind === "deploy-cue" || kind === "early-deploy" || kind === "wait-deploy";

  const viable = evaluated.filter(
    ({ result }) => isDirectKind(result.kind) || result.kind === "pushback",
  );

  // Pick recommended n:
  // 1. Direct timing with water cannon alive (<= 20s) AND Weedy S3 charged (>= 10s),
  //    preferring exact cue / early deploy, then shortest wait.
  // 2. Direct timing with water cannon alive (<= 20s) (even if Weedy needs SP support),
  //    preferring cue / early deploy, then shortest wait (closest to 10s charge).
  // 3. Direct timing (any), shortest wait.
  // 4. Pushback option (preferring SP ready & cannon alive).
  // 5. Block fallback.
  const pickBestDirect = (
    list: Array<{ n: AutoAtkCount; result: WeedyCalcResult }>,
  ): AutoAtkCount => {
    const exactCue = list.find(({ result }) => result.kind === "deploy-cue");
    if (exactCue) return exactCue.n;
    const earlyCue = list.find(({ result }) => result.kind === "early-deploy");
    if (earlyCue) return earlyCue.n;
    return list.reduce((best, cur) =>
      (cur.result.metrics?.waitFramesRaw ?? Infinity) <
        (best.result.metrics?.waitFramesRaw ?? Infinity)
        ? cur
        : best,
    ).n;
  };

  const pickRecommended = (): AutoAtkSelection => {
    const directInTimeAndAlive = viable.filter(
      ({ result }) =>
        isDirectKind(result.kind) &&
        !result.metrics?.cannonExpiredWarning &&
        result.metrics?.spStatus === "in-time",
    );
    if (directInTimeAndAlive.length > 0) {
      return pickBestDirect(directInTimeAndAlive);
    }

    const directWorkableAndAlive = viable.filter(
      ({ result }) =>
        isDirectKind(result.kind) &&
        !result.metrics?.cannonExpiredWarning &&
        result.metrics?.spStatus === "late-window",
    );
    if (directWorkableAndAlive.length > 0) {
      return pickBestDirect(directWorkableAndAlive);
    }

    const directAlive = viable.filter(
      ({ result }) =>
        isDirectKind(result.kind) && !result.metrics?.cannonExpiredWarning,
    );
    if (directAlive.length > 0) {
      return pickBestDirect(directAlive);
    }

    const directAny = viable.filter(({ result }) => isDirectKind(result.kind));
    if (directAny.length > 0) {
      return pickBestDirect(directAny);
    }

    const pushbacks = viable.filter(({ result }) => result.kind === "pushback");
    if (pushbacks.length > 0) {
      const ideal = pushbacks.find(
        ({ result }) =>
          !result.metrics?.cannonExpiredWarning &&
          result.metrics?.spStatus === "in-time",
      );
      if (ideal) return ideal.n;
      const workable = pushbacks.find(
        ({ result }) =>
          !result.metrics?.cannonExpiredWarning &&
          result.metrics?.spStatus === "late-window",
      );
      if (workable) return workable.n;
      const alive = pushbacks.find(
        ({ result }) => !result.metrics?.cannonExpiredWarning,
      );
      return (alive ?? pushbacks[0]!).n;
    }

    return "block";
  };

  const recommended = pickRecommended();

  const options: DynamicAutoAtkOption[] = viable.map(({ n, result }) => {
    let hint = "Cue";
    if (result.kind === "early-deploy" && result.metrics) {
      hint = `-${Math.round(-result.metrics.waitFramesRaw)}f cue`;
    } else if (result.kind === "wait-deploy" && result.metrics) {
      hint = `+${Math.max(0, result.metrics.waitSecondsRaw).toFixed(1)}s`;
    } else if (result.kind === "pushback") {
      const count = result.headline.match(/^\d+/)?.[0] ?? "1";
      hint = `${count} PB`;
    }

    const spStatus: SpReadinessStatus = result.metrics?.spStatus ?? "in-time";
    const spWarn = spStatus !== "in-time";
    const cannonWarn = Boolean(result.metrics?.cannonExpiredWarning);
    if (spStatus === "too-late") {
      hint += " · SP!";
    } else if (spStatus === "late-window") {
      hint += " · late SP";
    } else if (cannonWarn) {
      hint += " · >20s";
    }

    return {
      value: n,
      label: String(n),
      hint,
      kind: result.kind,
      spStatus,
      spInsufficientWarning: spWarn,
      cannonExpiredWarning: cannonWarn,
      isRecommended: recommended === n,
      result,
    };
  });

  // Single clean Block method option at the end
  const blockResult = buildBlockMethodResult(conditions);
  options.push({
    value: "block",
    label: "Block",
    hint: "Hold D10",
    kind: "block",
    spStatus: "in-time",
    spInsufficientWarning: false,
    cannonExpiredWarning: false,
    isRecommended: recommended === "block",
    result: blockResult,
  });

  return {
    options,
    recommended,
    isInvalid: false,
  };
}

export interface MatrixRow {
  conditions: WeedyBaseConditions;
  recommended: AutoAtkSelection;
  result: WeedyCalcResult;
}

/** Generates the 8 relic combinations for the active difficulty & slow %, each using its recommended n. */
export function generateRecommendedMatrix(
  difficulty: DifficultyTier,
  weedyModX: WeedyModXLevel,
  initialSpBuff: number,
  otherSlow: number,
): MatrixRow[] {
  const rows: MatrixRow[] = [];
  const bools = [false, true] as const;

  for (const caerulaArbor of bools) {
    for (const painfulHappiness of bools) {
      for (const paralysisCancels of bools) {
        const conditions: WeedyBaseConditions = {
          difficulty,
          weedyModX,
          initialSpBuff,
          caerulaArbor,
          painfulHappiness,
          paralysisCancels,
          otherSlow,
        };
        const plan = getDynamicAutoAtkPlan(conditions);
        const recOption =
          plan.options.find((o) => o.value === plan.recommended) ??
          plan.options[0];
        const result =
          recOption?.result ??
          calculateWeedyTiming({ ...conditions, autoAtk: 1 });
        rows.push({
          conditions,
          recommended: plan.recommended,
          result,
        });
      }
    }
  }
  return rows;
}
