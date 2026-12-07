import { StepIndicator } from "@/components/onboarding/step-indicator";
import { OnboardingStoreProvider } from "@/stores/onboarding/provider";

/**
 * A server component that renders the client provider. The provider (and so
 * the store) lives here rather than in the root layout: it's scoped to the
 * wizard, and a layout persists across navigation between its child routes.
 */
export default function OnboardingLayout({
  children,
}: LayoutProps<"/onboarding">) {
  return (
    <OnboardingStoreProvider>
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">Onboarding</h1>
        <StepIndicator />
        {children}
      </main>
    </OnboardingStoreProvider>
  );
}
