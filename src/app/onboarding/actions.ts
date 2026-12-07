"use server";

import {
  validateOnboarding,
  type StepFieldErrors,
} from "@/lib/schemas/onboarding";

export type SubmitOnboardingResult =
  | { ok: true; errors: null }
  | { ok: false; errors: StepFieldErrors };

/**
 * Never trust the client: the payload comes from browser storage and can be
 * anything, so it is re-validated here with the same zod schemas.
 */
export async function submitOnboarding(
  payload: unknown,
): Promise<SubmitOnboardingResult> {
  const result = validateOnboarding(payload);

  if (!result.success) {
    console.warn("[onboarding] rejected submission", result.errors);
    return { ok: false, errors: result.errors };
  }

  // Simulated persistence.
  await new Promise((resolve) => setTimeout(resolve, 800));
  console.log("[onboarding] saved", {
    ...result.data,
    // PII: keep server logs minimal even in a POC.
    personal: { ...result.data.personal, email: "<redacted>", phone: "<redacted>" },
  });

  return { ok: true, errors: null };
}
