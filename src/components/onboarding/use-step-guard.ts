"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  useHasHydrated,
  useOnboardingStore,
} from "@/stores/onboarding/provider";
import {
  canAccessStep,
  getFirstIncompleteStep,
  stepPath,
  type Step,
} from "@/stores/onboarding/steps";

/**
 * Client-side route guard. After hydration, redirects to the first incomplete
 * step if an earlier step isn't done; otherwise records `step` as current.
 *
 * With cacheComponents, Next keeps recently visited routes mounted but hidden
 * (React <Activity>). Effects are torn down while hidden and re-run when the
 * route is shown again, so this also re-checks on back/forward navigation.
 *
 * Returns `ready`: render the step only when true, so a redirecting page
 * never flashes its content.
 */
export function useStepGuard(step: Step, { enabled = true } = {}) {
  const router = useRouter();
  const hasHydrated = useHasHydrated();
  const completedSteps = useOnboardingStore((s) => s.completedSteps);
  const goToStep = useOnboardingStore((s) => s.goToStep);
  const allowed = canAccessStep(step, completedSteps);

  useEffect(() => {
    if (!hasHydrated || !enabled) return;
    if (allowed) {
      goToStep(step);
    } else {
      router.replace(stepPath(getFirstIncompleteStep(completedSteps)));
    }
  }, [hasHydrated, enabled, allowed, step, completedSteps, goToStep, router]);

  return { ready: hasHydrated && (allowed || !enabled) };
}
