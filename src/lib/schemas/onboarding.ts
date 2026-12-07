import { z } from "zod";

/**
 * One schema per wizard step, plus a combined schema for final submission.
 * These are shared by the client forms (react-hook-form resolver) and the
 * server action (re-validation), so client and server can't drift apart.
 */

export const ROLES = [
  "engineer",
  "designer",
  "product-manager",
  "data-scientist",
  "other",
] as const;

export const ROLE_LABELS: Record<(typeof ROLES)[number], string> = {
  engineer: "Engineer",
  designer: "Designer",
  "product-manager": "Product manager",
  "data-scientist": "Data scientist",
  other: "Other",
};

export const CHANNELS = ["email", "sms", "push"] as const;

export const CHANNEL_LABELS: Record<(typeof CHANNELS)[number], string> = {
  email: "Email",
  sms: "SMS",
  push: "Push notifications",
};

export const LANGUAGES = ["en", "es", "fr", "de", "hi"] as const;

export const LANGUAGE_LABELS: Record<(typeof LANGUAGES)[number], string> = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  hi: "Hindi",
};

export const personalSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name"),
  email: z.email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number"),
});

export const professionalSchema = z.object({
  role: z.enum(ROLES, { error: "Select a role" }),
  organization: z.string().trim().min(1, "Enter your organization"),
  yearsOfExperience: z
    .number({ error: "Enter a number" })
    .int("Use whole years")
    .min(0, "Can't be negative")
    .max(60, "That seems too high"),
});

export const preferencesSchema = z.object({
  channels: z.array(z.enum(CHANNELS)).min(1, "Pick at least one channel"),
  language: z.enum(LANGUAGES, { error: "Select a language" }),
  // boolean + refine (not z.literal(true)) so an unchecked box (`false`) is a
  // valid draft value, while submission still requires `true`.
  termsAccepted: z
    .boolean({ error: "You must accept the terms" })
    .refine((v) => v, "You must accept the terms"),
});

export const onboardingSchema = z.object({
  personal: personalSchema,
  professional: professionalSchema,
  preferences: preferencesSchema,
});

export type PersonalData = z.infer<typeof personalSchema>;
export type ProfessionalData = z.infer<typeof professionalSchema>;
export type PreferencesData = z.infer<typeof preferencesSchema>;
export type OnboardingData = z.infer<typeof onboardingSchema>;

export const stepSchemas = {
  personal: personalSchema,
  professional: professionalSchema,
  preferences: preferencesSchema,
} as const;

/** Field errors grouped by step, e.g. `{ personal: { email: ["..."] } }`. */
export type StepFieldErrors = Partial<
  Record<keyof typeof stepSchemas, Record<string, string[]>>
>;

/**
 * Validate a full payload and group issues by step. Pure, so it is unit
 * tested directly and reused by the server action.
 */
export function validateOnboarding(
  payload: unknown,
):
  | { success: true; data: OnboardingData; errors: null }
  | { success: false; data: null; errors: StepFieldErrors } {
  const result = onboardingSchema.safeParse(payload);
  if (result.success) return { success: true, data: result.data, errors: null };

  const errors: StepFieldErrors = {};
  for (const issue of result.error.issues) {
    const [step, field = "_form"] = issue.path.map(String);
    if (!(step in stepSchemas)) continue;
    const stepKey = step as keyof typeof stepSchemas;
    const stepErrors = (errors[stepKey] ??= {});
    (stepErrors[field] ??= []).push(issue.message);
  }
  return { success: false, data: null, errors };
}
