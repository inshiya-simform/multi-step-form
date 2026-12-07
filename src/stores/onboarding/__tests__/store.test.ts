import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StateStorage } from "zustand/middleware";
import { validateOnboarding } from "@/lib/schemas/onboarding";
import {
  createOnboardingStore,
  initialOnboardingState,
  ONBOARDING_STORAGE_KEY,
  type OnboardingStore,
} from "../store";
import { canAccessStep, getFirstIncompleteStep } from "../steps";

/** In-memory stand-in for sessionStorage. */
function memoryStorage(): StateStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

describe("onboarding store (outside React)", () => {
  let store: OnboardingStore;
  let storage: ReturnType<typeof memoryStorage>;

  // Each test gets its own store from the factory: no shared state.
  beforeEach(() => {
    storage = memoryStorage();
    store = createOnboardingStore({ storage });
  });

  it("starts empty and not hydrated", () => {
    const s = store.getState();
    expect(s.personal).toEqual({});
    expect(s.completedSteps).toEqual([]);
    expect(s.currentStep).toBe("personal");
    expect(s.hasHydrated).toBe(false);
  });

  it("setStepData merges into the step's slice only", () => {
    const { setStepData } = store.getState();
    setStepData("personal", { fullName: "Ada Lovelace" });
    setStepData("personal", { email: "ada@example.com" });

    const s = store.getState();
    expect(s.personal).toEqual({
      fullName: "Ada Lovelace",
      email: "ada@example.com",
    });
    expect(s.professional).toEqual({});
  });

  it("setStepData leaves other slices referentially stable", () => {
    const before = store.getState().professional;
    store.getState().setStepData("personal", { fullName: "Ada" });
    expect(store.getState().professional).toBe(before);
  });

  it("markStepComplete is idempotent and keeps canonical order", () => {
    const { markStepComplete } = store.getState();
    markStepComplete("professional");
    markStepComplete("personal");
    const afterTwo = store.getState().completedSteps;
    markStepComplete("personal");

    expect(store.getState().completedSteps).toEqual([
      "personal",
      "professional",
    ]);
    // no-op: same reference, so subscribers don't re-render
    expect(store.getState().completedSteps).toBe(afterTwo);
  });

  it("goToStep records the current step", () => {
    store.getState().goToStep("preferences");
    expect(store.getState().currentStep).toBe("preferences");
  });

  it("reset restores the initial state but keeps hasHydrated", () => {
    store.setState({ hasHydrated: true });
    const s = store.getState();
    s.setStepData("personal", { fullName: "Ada" });
    s.markStepComplete("personal");
    s.goToStep("professional");

    store.getState().reset();

    const after = store.getState();
    expect(after).toMatchObject(initialOnboardingState);
    expect(after.hasHydrated).toBe(true);
  });

  it("stores are isolated from each other", () => {
    const other = createOnboardingStore({ storage: memoryStorage() });
    store.getState().setStepData("personal", { fullName: "Ada" });
    expect(other.getState().personal).toEqual({});
  });

  it("persists only data (no actions, no hasHydrated)", () => {
    store.getState().setStepData("personal", { fullName: "Ada" });
    const saved = JSON.parse(storage.data.get(ONBOARDING_STORAGE_KEY)!);
    expect(Object.keys(saved.state).sort()).toEqual(
      [
        "completedSteps",
        "currentStep",
        "personal",
        "preferences",
        "professional",
      ].sort(),
    );
    expect(saved.version).toBe(1);
  });

  it("does not read storage until rehydrate() is called (skipHydration)", async () => {
    store.getState().setStepData("personal", { fullName: "Ada" });
    store.getState().markStepComplete("personal");

    // A second store on the same storage simulates a page refresh.
    const refreshed = createOnboardingStore({ storage });
    expect(refreshed.getState().personal).toEqual({});

    await refreshed.persist.rehydrate();
    expect(refreshed.getState().personal).toEqual({ fullName: "Ada" });
    expect(refreshed.getState().completedSteps).toEqual(["personal"]);
  });

  it("clearStorage removes the persisted entry", () => {
    store.getState().setStepData("personal", { fullName: "Ada" });
    store.getState().reset();
    store.persist.clearStorage();
    expect(storage.data.has(ONBOARDING_STORAGE_KEY)).toBe(false);
  });

  it("without storage (server), state updates don't throw", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const serverStore = createOnboardingStore();
    expect(() =>
      serverStore.getState().setStepData("personal", { fullName: "x" }),
    ).not.toThrow();
    warn.mockRestore();
  });
});

describe("getFirstIncompleteStep", () => {
  it.each([
    [[], "personal"],
    [["personal"], "professional"],
    [["personal", "professional"], "preferences"],
    [["personal", "professional", "preferences"], "review"],
    // a gap: step 2 incomplete even though step 3 is complete
    [["personal", "preferences"], "professional"],
    [["professional", "preferences"], "personal"],
  ] as const)("completed=%j -> %s", (completed, expected) => {
    expect(getFirstIncompleteStep(completed)).toBe(expected);
  });

  it("works against live store state", () => {
    const store = createOnboardingStore({ storage: memoryStorage() });
    expect(getFirstIncompleteStep(store.getState().completedSteps)).toBe(
      "personal",
    );
    store.getState().markStepComplete("personal");
    expect(getFirstIncompleteStep(store.getState().completedSteps)).toBe(
      "professional",
    );
  });
});

describe("canAccessStep", () => {
  it("allows completed steps and the first incomplete one", () => {
    expect(canAccessStep("personal", [])).toBe(true);
    expect(canAccessStep("professional", [])).toBe(false);
    expect(canAccessStep("review", [])).toBe(false);
    expect(canAccessStep("professional", ["personal"])).toBe(true);
    expect(canAccessStep("personal", ["personal"])).toBe(true);
    expect(
      canAccessStep("review", ["personal", "professional", "preferences"]),
    ).toBe(true);
  });
});

describe("validateOnboarding (used by the server action)", () => {
  const valid = {
    personal: {
      fullName: "Ada Lovelace",
      email: "ada@example.com",
      phone: "+44 20 7946 0958",
    },
    professional: {
      role: "engineer",
      organization: "Analytical Engines",
      yearsOfExperience: 10,
    },
    preferences: { channels: ["email"], language: "en", termsAccepted: true },
  };

  it("accepts a valid payload", () => {
    expect(validateOnboarding(valid).success).toBe(true);
  });

  it("groups field errors by step", () => {
    const result = validateOnboarding({
      ...valid,
      personal: { ...valid.personal, email: "nope" },
      preferences: { ...valid.preferences, termsAccepted: false },
    });
    expect(result.success).toBe(false);
    expect(Object.keys(result.errors!.personal!)).toEqual(["email"]);
    expect(Object.keys(result.errors!.preferences!)).toEqual([
      "termsAccepted",
    ]);
    expect(result.errors!.professional).toBeUndefined();
  });

  it("reports a missing step", () => {
    const result = validateOnboarding({
      professional: valid.professional,
      preferences: valid.preferences,
    });
    expect(result.errors!.personal).toBeDefined();
  });
});
