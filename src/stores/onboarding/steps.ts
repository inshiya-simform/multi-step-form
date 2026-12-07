/**
 * Step metadata and pure guard helpers. No React, no Next: unit-testable and
 * usable from both the store and components.
 */

/** Steps that collect data (and can be marked complete). */
export const DATA_STEPS = ["personal", "professional", "preferences"] as const;
export type DataStep = (typeof DATA_STEPS)[number];

/** Every routable wizard step, in order. */
export const STEPS = [...DATA_STEPS, "review"] as const;
export type Step = (typeof STEPS)[number];

export const STEP_LABELS: Record<Step, string> = {
  personal: "Personal",
  professional: "Professional",
  preferences: "Preferences",
  review: "Review",
};

export const stepPath = (step: Step) => `/onboarding/${step}` as const;

export const stepIndex = (step: Step) => STEPS.indexOf(step);

export const isDataStep = (step: Step): step is DataStep =>
  (DATA_STEPS as readonly string[]).includes(step);

/**
 * The first step the user still has to complete. Returns "review" once every
 * data step is complete.
 */
export function getFirstIncompleteStep(
  completedSteps: readonly DataStep[],
): Step {
  return DATA_STEPS.find((s) => !completedSteps.includes(s)) ?? "review";
}

/** A step is reachable when every step before it is complete. */
export function canAccessStep(
  step: Step,
  completedSteps: readonly DataStep[],
): boolean {
  return stepIndex(step) <= stepIndex(getFirstIncompleteStep(completedSteps));
}
