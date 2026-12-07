"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, type DefaultValues, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { stepSchemas } from "@/lib/schemas/onboarding";
import { useOnboardingStoreApi } from "@/stores/onboarding/provider";
import {
  STEPS,
  stepIndex,
  stepPath,
  type DataStep,
} from "@/stores/onboarding/steps";

type Schema<S extends DataStep> = (typeof stepSchemas)[S];
type Input<S extends DataStep> = z.input<Schema<S>>;
type Output<S extends DataStep> = z.output<Schema<S>>;

/**
 * Shared wiring for a data step:
 * - react-hook-form + zod, pre-filled from the store
 * - Next: validate, write to the store, mark complete, go forward
 * - Back: save the raw values (no validation), go back
 *
 * Keystrokes stay in react-hook-form's local state. The store is written only
 * on Next/Back, so typing never notifies store subscribers (step indicator,
 * other steps).
 */
export function useStepForm<S extends DataStep>(
  step: S,
  emptyValues: DefaultValues<Input<S>>,
) {
  const router = useRouter();
  const store = useOnboardingStoreApi();

  // Read once with getState(): the form needs initial values, not a
  // subscription. Subscribing would re-render the form on every store write.
  const fromStore = () =>
    ({ ...emptyValues, ...store.getState()[step] }) as DefaultValues<Input<S>>;

  const form = useForm<Input<S>, unknown, Output<S>>({
    // The generic S makes zod's resolver overloads unresolvable; the runtime
    // schema always matches the step.
    resolver: zodResolver(stepSchemas[step] as never) as unknown as Resolver<
      Input<S>,
      unknown,
      Output<S>
    >,
    defaultValues: fromStore(),
    mode: "onTouched",
  });

  // Re-sync from the store whenever the step becomes visible. With Activity,
  // a hidden route keeps its form state. If the store changed while it was
  // hidden (e.g. reset() after submit), stale values would reappear without
  // this.
  useEffect(() => {
    form.reset(fromStore());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run on show only
  }, []);

  const i = stepIndex(step);
  const prev = i > 0 ? STEPS[i - 1] : null;
  const next = STEPS[i + 1];

  const onNext = form.handleSubmit((values) => {
    const { setStepData, markStepComplete } = store.getState();
    setStepData(step, values as never);
    markStepComplete(step);
    router.push(stepPath(next));
  });

  const onBack = prev
    ? () => {
        // Save partial, possibly invalid input so nothing typed is lost.
        store.getState().setStepData(step, form.getValues() as never);
        router.push(stepPath(prev));
      }
    : undefined;

  return { form, onNext, onBack };
}
