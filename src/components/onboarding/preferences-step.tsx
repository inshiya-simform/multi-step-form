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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CHANNEL_LABELS,
  CHANNELS,
  LANGUAGE_LABELS,
  LANGUAGES,
} from "@/lib/schemas/onboarding";
import { StepActions } from "./step-actions";
import { StepSkeleton } from "./step-skeleton";
import { useStepForm } from "./use-step-form";
import { useStepGuard } from "./use-step-guard";

export function PreferencesStep() {
  const { ready } = useStepGuard("preferences");
  return ready ? <PreferencesForm /> : <StepSkeleton />;
}

function PreferencesForm() {
  const id = useId();
  const { form, onNext, onBack } = useStepForm("preferences", {
    channels: [],
    language: undefined,
    termsAccepted: false,
  });

  return (
    <form onSubmit={onNext} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
          <CardDescription>How should we reach you?</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Controller
              name="channels"
              control={form.control}
              render={({ field, fieldState }) => (
                <FieldSet data-invalid={fieldState.invalid}>
                  <FieldLegend variant="label">Notification channels</FieldLegend>
                  <FieldGroup data-slot="checkbox-group" className="gap-3">
                    {CHANNELS.map((channel) => {
                      const value = field.value ?? [];
                      const checked = value.includes(channel);
                      return (
                        <Field key={channel} orientation="horizontal">
                          <Checkbox
                            id={`${id}-channel-${channel}`}
                            name={field.name}
                            checked={checked}
                            onBlur={field.onBlur}
                            aria-invalid={fieldState.invalid}
                            onCheckedChange={(next) =>
                              field.onChange(
                                next === true
                                  ? [...value, channel]
                                  : value.filter((c) => c !== channel),
                              )
                            }
                          />
                          <FieldLabel
                            htmlFor={`${id}-channel-${channel}`}
                            className="font-normal"
                          >
                            {CHANNEL_LABELS[channel]}
                          </FieldLabel>
                        </Field>
                      );
                    })}
                  </FieldGroup>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </FieldSet>
              )}
            />
            <Controller
              name="language"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${id}-language`}>Language</FieldLabel>
                  <Select
                    name={field.name}
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger
                      id={`${id}-language`}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      aria-invalid={fieldState.invalid}
                      className="w-full"
                    >
                      <SelectValue placeholder="Select a language" />
                    </SelectTrigger>
                    <SelectContent>
                      {LANGUAGES.map((l) => (
                        <SelectItem key={l} value={l}>
                          {LANGUAGE_LABELS[l]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="termsAccepted"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field orientation="horizontal" data-invalid={fieldState.invalid}>
                  <Checkbox
                    id={`${id}-terms`}
                    name={field.name}
                    ref={field.ref}
                    checked={field.value === true}
                    onCheckedChange={(next) => field.onChange(next === true)}
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                  />
                  <div className="space-y-1">
                    <FieldLabel htmlFor={`${id}-terms`} className="font-normal">
                      I accept the terms and conditions
                    </FieldLabel>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </div>
                </Field>
              )}
            />
          </FieldGroup>
        </CardContent>
        <StepActions onBack={onBack} nextLabel="Review" />
      </Card>
    </form>
  );
}
