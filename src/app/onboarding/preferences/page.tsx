import type { Metadata } from "next";
import { PreferencesStep } from "@/components/onboarding/preferences-step";

export const metadata: Metadata = { title: "Preferences · Onboarding" };

export default function PreferencesPage() {
  return <PreferencesStep />;
}
