import type { Metadata } from "next";
import { PersonalStep } from "@/components/onboarding/personal-step";

export const metadata: Metadata = { title: "Personal · Onboarding" };

export default function PersonalPage() {
  return <PersonalStep />;
}
