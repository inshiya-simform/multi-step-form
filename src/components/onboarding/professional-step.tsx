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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ROLE_LABELS, ROLES } from "@/lib/schemas/onboarding";
import { StepActions } from "./step-actions";
import { StepSkeleton } from "./step-skeleton";
import { useStepForm } from "./use-step-form";
import { useStepGuard } from "./use-step-guard";

export function ProfessionalStep() {
  const { ready } = useStepGuard("professional");
  return ready ? <ProfessionalForm /> : <StepSkeleton />;
}

function ProfessionalForm() {
  const id = useId();
  const { form, onNext, onBack } = useStepForm("professional", {
    role: undefined,
    organization: "",
    yearsOfExperience: undefined,
  });

  return (
    <form onSubmit={onNext} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Professional details</CardTitle>
          <CardDescription>What do you do?</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Controller
              name="role"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${id}-role`}>Role</FieldLabel>
                  <Select
                    name={field.name}
                    // "" shows the placeholder and keeps the Select controlled
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger
                      id={`${id}-role`}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      aria-invalid={fieldState.invalid}
                      className="w-full"
                    >
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="organization"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${id}-organization`}>Organization</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id={`${id}-organization`}
                    autoComplete="organization"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="yearsOfExperience"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${id}-years`}>Years of experience</FieldLabel>
                  <Input
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    id={`${id}-years`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={60}
                    value={field.value ?? ""}
                    // Store a number (or undefined when empty), not a string.
                    onChange={(e) =>
                      field.onChange(
                        e.target.value === "" ? undefined : e.target.valueAsNumber,
                      )
                    }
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
