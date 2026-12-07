import type { Metadata } from "next";
import { ProfessionalStep } from "@/components/onboarding/professional-step";

export const metadata: Metadata = { title: "Professional · Onboarding" };

export default function ProfessionalPage() {
  return <ProfessionalStep />;
}
