import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  DEFAULT_CONDITIONS,
  type AutoAtkSelection,
  type DifficultyTier,
  type WeedyBaseConditions,
  type WeedyModXLevel,
} from "@/features/tools/weedy-highmore/calculator";

export type HolemoreEffectKey =
  | "caerulaArbor"
  | "painfulHappiness"
  | "paralysisCancels";

export type HolemoreCueView = "unpaused" | "paused";

interface HolemoreStore {
  difficulty: DifficultyTier;
  weedyModX: WeedyModXLevel;
  initialSpBuffRaw: string;
  caerulaArbor: boolean;
  painfulHappiness: boolean;
  paralysisCancels: boolean;
  otherSlowRaw: string;
  manualSelection: AutoAtkSelection | null;
  highlightedAtk: number | null;
  guideOpen: boolean;
  cueView: HolemoreCueView;
  formulasOpen: boolean;
  matrixOpen: boolean;

  setDifficulty: (next: DifficultyTier) => void;
  setWeedyModX: (next: WeedyModXLevel) => void;
  setInitialSpBuffRaw: (raw: string) => void;
  toggleEffect: (key: HolemoreEffectKey) => void;
  setOtherSlowRaw: (raw: string) => void;
  setManualSelection: (next: AutoAtkSelection | null) => void;
  setHighlightedAtk: (atk: number | null) => void;
  toggleGuideOpen: () => void;
  setCueView: (view: HolemoreCueView) => void;
  toggleFormulasOpen: () => void;
  toggleMatrixOpen: () => void;
  applyMatrixRow: (row: WeedyBaseConditions) => void;
  resetAll: () => void;
}

const INITIAL_PARAMS = {
  difficulty: DEFAULT_CONDITIONS.difficulty,
  weedyModX: DEFAULT_CONDITIONS.weedyModX,
  initialSpBuffRaw: String(DEFAULT_CONDITIONS.initialSpBuff),
  caerulaArbor: DEFAULT_CONDITIONS.caerulaArbor,
  painfulHappiness: DEFAULT_CONDITIONS.painfulHappiness,
  paralysisCancels: DEFAULT_CONDITIONS.paralysisCancels,
  otherSlowRaw: String(DEFAULT_CONDITIONS.otherSlow),
  manualSelection: null as AutoAtkSelection | null,
};

export const useHolemoreStore = create<HolemoreStore>()(
  persist(
    (set) => ({
      ...INITIAL_PARAMS,
      highlightedAtk: null,
      guideOpen: false,
      cueView: "unpaused",
      formulasOpen: false,
      matrixOpen: false,

      setDifficulty: (difficulty) => set({ difficulty, manualSelection: null }),
      setWeedyModX: (weedyModX) => set({ weedyModX, manualSelection: null }),
      setInitialSpBuffRaw: (initialSpBuffRaw) =>
        set({ initialSpBuffRaw, manualSelection: null }),

      toggleEffect: (key) =>
        set((state) => ({
          [key]: !state[key],
          manualSelection: null,
        })),

      setOtherSlowRaw: (otherSlowRaw) =>
        set({ otherSlowRaw, manualSelection: null }),

      setManualSelection: (manualSelection) => set({ manualSelection }),
      setHighlightedAtk: (highlightedAtk) => set({ highlightedAtk }),

      toggleGuideOpen: () => set((state) => ({ guideOpen: !state.guideOpen })),
      setCueView: (cueView) => set({ cueView }),
      toggleFormulasOpen: () =>
        set((state) => ({ formulasOpen: !state.formulasOpen })),
      toggleMatrixOpen: () =>
        set((state) => ({ matrixOpen: !state.matrixOpen })),

      applyMatrixRow: (row) =>
        set({
          difficulty: row.difficulty,
          caerulaArbor: row.caerulaArbor,
          painfulHappiness: row.painfulHappiness,
          paralysisCancels: row.paralysisCancels,
          manualSelection: null,
        }),

      resetAll: () => set({ ...INITIAL_PARAMS }),
    }),
    {
      name: "kalsite-holemore-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        difficulty: state.difficulty,
        weedyModX: state.weedyModX,
        initialSpBuffRaw: state.initialSpBuffRaw,
        caerulaArbor: state.caerulaArbor,
        painfulHappiness: state.painfulHappiness,
        paralysisCancels: state.paralysisCancels,
        otherSlowRaw: state.otherSlowRaw,
        manualSelection: state.manualSelection,
        guideOpen: state.guideOpen,
        cueView: state.cueView,
        formulasOpen: state.formulasOpen,
        matrixOpen: state.matrixOpen,
      }),
    },
  ),
);
