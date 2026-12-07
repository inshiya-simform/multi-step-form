import { createStore } from "zustand/vanilla";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import type {
  PersonalData,
  PreferencesData,
  ProfessionalData,
} from "@/lib/schemas/onboarding";
import { DATA_STEPS, type DataStep, type Step } from "./steps";

/*
 * WHY A FACTORY INSTEAD OF A MODULE-LEVEL `create()` STORE
 * --------------------------------------------------------
 * In Next.js, modules are evaluated once per server process and then shared
 * by every request that process handles. A store created at module scope
 * (`export const useStore = create(...)`) is therefore a singleton on the
 * server: if anything writes to it during a server render, the next user's
 * request sees that data. That is a cross-request state leak.
 *
 * Instead, `createOnboardingStore()` returns a fresh vanilla store, and
 * `OnboardingStoreProvider` creates exactly one per mounted React tree
 * (per request on the server, once per tab in the browser) and hands it down
 * through Context. The same factory gives each unit test an isolated store.
 */

/**
 * Drafts are partial: "Back" saves whatever is typed without validating, so
 * a slice may hold incomplete or not-yet-valid values. The zod schemas are
 * applied when a step is submitted and again on the server.
 */
export type OnboardingDrafts = {
  personal: Partial<PersonalData>;
  professional: Partial<ProfessionalData>;
  preferences: Partial<PreferencesData>;
};

export type OnboardingDataState = OnboardingDrafts & {
  completedSteps: DataStep[];
  currentStep: Step;
};

export type OnboardingActions = {
  /** Shallow-merges `data` into that step's slice. */
  setStepData: <S extends DataStep>(
    step: S,
    data: Partial<OnboardingDrafts[S]>,
  ) => void;
  markStepComplete: (step: DataStep) => void;
  /**
   * Records which step is active. The store doesn't navigate: routing belongs
   * to the components, so the store stays framework-agnostic and testable.
   */
  goToStep: (step: Step) => void;
  reset: () => void;
};

export type OnboardingState = OnboardingDataState &
  OnboardingActions & {
    /** True once sessionStorage has been read (never persisted). */
    hasHydrated: boolean;
  };

export type OnboardingStore = ReturnType<typeof createOnboardingStore>;

export const ONBOARDING_STORAGE_KEY = "onboarding-wizard";

export const initialOnboardingState: OnboardingDataState = {
  personal: {},
  professional: {},
  preferences: {},
  completedSteps: [],
  currentStep: "personal",
};

type CreateOptions = {
  initState?: Partial<OnboardingDataState>;
  /**
   * Where to persist. Defaults to sessionStorage (refresh keeps the data,
   * closing the tab clears it). Tests pass an in-memory storage; on the
   * server there is no storage, and nothing is written there anyway.
   */
  storage?: StateStorage;
};

// Throwing (rather than returning undefined) makes createJSONStorage return
// undefined, which persist treats as "no storage". Returning undefined would
// instead wrap it and crash on the first getItem.
const browserSessionStorage = (): StateStorage => {
  if (typeof window === "undefined") throw new Error("no sessionStorage");
  return window.sessionStorage;
};

export function createOnboardingStore({
  initState,
  storage,
}: CreateOptions = {}) {
  return createStore<OnboardingState>()(
    persist(
      (set) => ({
        ...initialOnboardingState,
        ...initState,
        hasHydrated: false,

        setStepData: (step, data) =>
          set((state) => ({ [step]: { ...state[step], ...data } })),

        markStepComplete: (step) =>
          set((state) =>
            state.completedSteps.includes(step)
              ? state // unchanged reference: subscribers don't re-render
              : {
                  // keep canonical order regardless of completion order
                  completedSteps: DATA_STEPS.filter(
                    (s) => s === step || state.completedSteps.includes(s),
                  ),
                },
          ),

        goToStep: (step) =>
          set((state) =>
            state.currentStep === step ? state : { currentStep: step },
          ),

        // Keeps hasHydrated: reset clears data, not the hydration status.
        reset: () => set({ ...initialOnboardingState }),
      }),
      {
        name: ONBOARDING_STORAGE_KEY,
        version: 1,
        storage: createJSONStorage(() => storage ?? browserSessionStorage()),
        // Persist data only: never actions or the hydration flag.
        partialize: ({
          personal,
          professional,
          preferences,
          completedSteps,
          currentStep,
        }): OnboardingDataState => ({
          personal,
          professional,
          preferences,
          completedSteps,
          currentStep,
        }),
        // The server render and the first client render must both see the
        // initial (empty) state, or React reports a hydration mismatch. So we
        // don't read storage while the store is created; the provider calls
        // `persist.rehydrate()` in an effect after the first client render.
        skipHydration: true,
      },
    ),
  );
}
