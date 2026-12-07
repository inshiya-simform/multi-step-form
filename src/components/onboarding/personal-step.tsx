"use client";

import { useId } from "react";
import { Controller } from "react-hook-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { StepActions } from "./step-actions";
import { StepSkeleton } from "./step-skeleton";
import { useStepForm } from "./use-step-form";
import { useStepGuard } from "./use-step-guard";

export function PersonalStep() {
  const { ready } = useStepGuard("personal");
  return ready ? <PersonalForm /> : <StepSkeleton />;
}

function PersonalForm() {
  // Hidden routes stay in the DOM under Activity, so ids must be unique.
  const id = useId();
  const { form, onNext, onBack } = useStepForm("personal", {
    fullName: "",
    email: "",
    phone: "",
  });

  return (
    <form onSubmit={onNext} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Personal details</CardTitle>
          <CardDescription>Tell us who you are.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Controller
              name="fullName"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${id}-fullName`}>Full name</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id={`${id}-fullName`}
                    autoComplete="name"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${id}-email`}>Email</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id={`${id}-email`}
                    type="email"
                    autoComplete="email"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="phone"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${id}-phone`}>Phone</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id={`${id}-phone`}
                    type="tel"
                    autoComplete="tel"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </FieldGroup>
        </CardContent>
        <StepActions onBack={onBack} />
      </Card>
    </form>
  );
}
