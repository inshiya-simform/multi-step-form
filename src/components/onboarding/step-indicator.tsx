"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useShallow } from "zustand/react/shallow";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useOnboardingStore } from "@/stores/onboarding/provider";
import {
  canAccessStep,
  DATA_STEPS,
  STEP_LABELS,
  STEPS,
  stepPath,
} from "@/stores/onboarding/steps";

/**
 * Subscribes to exactly three fields. useShallow compares the returned
 * object's fields, so the new object built on each call doesn't trigger
 * re-renders. Typing in a step form writes nothing to the store, so this
 * component doesn't re-render while the user types.
 */
export function StepIndicator() {
  const pathname = usePathname();
  const { currentStep, completedSteps, hasHydrated } = useOnboardingStore(
    useShallow((s) => ({
      currentStep: s.currentStep,
      completedSteps: s.completedSteps,
      hasHydrated: s.hasHydrated,
    })),
  );

  if (pathname === "/onboarding/success") return null;

  if (!hasHydrated) {
    return (
      <div className="space-y-3" aria-hidden>
        <div className="flex gap-2">
          {STEPS.map((s) => (
            <div key={s} className="h-8 flex-1 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
        <div className="h-2 animate-pulse rounded-full bg-muted" />
      </div>
    );
  }

  const progress = (completedSteps.length / DATA_STEPS.length) * 100;

  return (
    <nav aria-label="Onboarding progress" className="space-y-3">
      <ol className="flex gap-2 text-sm">
        {STEPS.map((step, i) => {
          const isCurrent = step === currentStep;
          const isDone = step !== "review" && completedSteps.includes(step);
          const reachable = canAccessStep(step, completedSteps);
          const label = (
            <>
              <span className="tabular-nums">{i + 1}.</span> {STEP_LABELS[step]}
              {isDone && <span className="sr-only"> (completed)</span>}
            </>
          );
          const className = cn(
            "block rounded-md border px-3 py-1.5 text-center",
            isCurrent && "border-primary bg-primary text-primary-foreground",
            !isCurrent && isDone && "border-primary/40",
            !reachable && "text-muted-foreground opacity-60",
          );
          return (
            <li key={step} className="flex-1">
              {reachable && !isCurrent ? (
                <Link href={stepPath(step)} className={cn(className, "hover:bg-muted")}>
                  {label}
                </Link>
              ) : (
                <span
                  className={className}
                  aria-current={isCurrent ? "step" : undefined}
                >
                  {label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <Progress value={progress} aria-label={`${Math.round(progress)}% complete`} />
    </nav>
  );
}
