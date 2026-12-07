"use client";

import { useLayoutEffect, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { submitOnboarding } from "@/app/onboarding/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  CHANNEL_LABELS,
  LANGUAGE_LABELS,
  ROLE_LABELS,
  type StepFieldErrors,
} from "@/lib/schemas/onboarding";
import {
  useOnboardingStore,
  useOnboardingStoreApi,
} from "@/stores/onboarding/provider";
import {
  DATA_STEPS,
  STEP_LABELS,
  stepPath,
  type DataStep,
} from "@/stores/onboarding/steps";
import { StepSkeleton } from "./step-skeleton";
import { useStepGuard } from "./use-step-guard";

const FIELD_LABELS: Record<string, string> = {
  fullName: "Full name",
  email: "Email",
  phone: "Phone",
  role: "Role",
  organization: "Organization",
  yearsOfExperience: "Years of experience",
  channels: "Notification channels",
  language: "Language",
  termsAccepted: "Terms accepted",
  _form: "Section",
};

export function ReviewStep() {
  // Set just before reset() on success, so this page's own guard doesn't
  // redirect to step 1 (the store is now empty) while the push to /success
  // is still in flight.
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<StepFieldErrors | null>(null);

  // Under Activity this page stays mounted when hidden. Clear transient state
  // on hide, so coming back later re-runs the guard and shows no stale errors.
  useLayoutEffect(
    () => () => {
      setSubmitted(false);
      setServerErrors(null);
    },
    [],
  );

  const { ready } = useStepGuard("review", { enabled: !submitted });
  if (!ready) return <StepSkeleton />;
  if (submitted) return <StepSkeleton />;

  return (
    <ReviewContent
      serverErrors={serverErrors}
      onErrors={setServerErrors}
      onSubmitted={() => flushSync(() => setSubmitted(true))}
    />
  );
}

function ReviewContent({
  serverErrors,
  onErrors,
  onSubmitted,
}: {
  serverErrors: StepFieldErrors | null;
  onErrors: (e: StepFieldErrors | null) => void;
  onSubmitted: () => void;
}) {
  const router = useRouter();
  const store = useOnboardingStoreApi();
  const [isPending, startTransition] = useTransition();

  // Three slice references. useShallow compares them field by field, so the
  // object built on each call doesn't cause re-renders.
  const { personal, professional, preferences } = useOnboardingStore(
    useShallow((s) => ({
      personal: s.personal,
      professional: s.professional,
      preferences: s.preferences,
    })),
  );

  const onSubmit = () => {
    onErrors(null);
    startTransition(async () => {
      const result = await submitOnboarding({ personal, professional, preferences });
      if (!result.ok) {
        startTransition(() => onErrors(result.errors));
        toast.error("Some details need fixing before we can submit.");
        return;
      }
      // Order matters: disable the guard (synchronously), then clear the
      // store and sessionStorage, then navigate.
      onSubmitted();
      store.getState().reset();
      store.persist.clearStorage();
      toast.success("You're all set! Onboarding complete.");
      router.push("/onboarding/success");
    });
  };

  const sections: Record<DataStep, [string, string][]> = {
    personal: [
      ["Full name", personal.fullName ?? "—"],
      ["Email", personal.email ?? "—"],
      ["Phone", personal.phone ?? "—"],
    ],
    professional: [
      ["Role", professional.role ? ROLE_LABELS[professional.role] : "—"],
      ["Organization", professional.organization || "—"],
      ["Years of experience", professional.yearsOfExperience?.toString() ?? "—"],
    ],
    preferences: [
      [
        "Notification channels",
        preferences.channels?.length
          ? preferences.channels.map((c) => CHANNEL_LABELS[c]).join(", ")
          : "—",
      ],
      ["Language", preferences.language ? LANGUAGE_LABELS[preferences.language] : "—"],
      ["Terms accepted", preferences.termsAccepted ? "Yes" : "No"],
    ],
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Review</CardTitle>
        <CardDescription>Check your details before submitting.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {serverErrors && (
          <div
            role="alert"
            className="rounded-md border border-destructive/50 bg-destructive/5 p-3 text-sm text-destructive"
          >
            The server rejected some fields. Fix them in the steps below.
          </div>
        )}
        {DATA_STEPS.map((step) => {
          const errors = serverErrors?.[step];
          return (
            <section key={step} aria-labelledby={`review-${step}`} className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 id={`review-${step}`} className="font-medium">
                  {STEP_LABELS[step]}
                </h3>
                <Button asChild variant="link" size="sm">
                  <Link href={stepPath(step)}>Edit</Link>
                </Button>
              </div>
              <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
                {sections[step].map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              {errors && (
                <ul className="space-y-1 text-sm text-destructive">
                  {Object.entries(errors).map(([field, messages]) => (
                    <li key={field}>
                      {FIELD_LABELS[field] ?? field}: {messages.join(", ")}{" "}
                      <Link href={stepPath(step)} className="underline">
                        Fix in {STEP_LABELS[step]}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </CardContent>
      <CardFooter className="justify-between">
        <Button asChild variant="outline">
          <Link href={stepPath("preferences")}>Back</Link>
        </Button>
        <Button onClick={onSubmit} disabled={isPending} aria-busy={isPending}>
          {isPending ? "Submitting…" : "Submit"}
        </Button>
      </CardFooter>
    </Card>
  );
}
