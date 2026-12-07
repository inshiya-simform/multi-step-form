"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useStore } from "zustand";
import {
  createOnboardingStore,
  type OnboardingState,
  type OnboardingStore,
} from "./store";

const OnboardingStoreContext = createContext<OnboardingStore | null>(null);

/**
 * Owns one store per mounted tree (see the factory comment in store.ts for
 * why there is no module-level store). It lives in the onboarding layout, so
 * it survives navigation between steps.
 */
export function OnboardingStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // Lazy useState initializer: created once per mount, never on re-render.
  const [store] = useState(createOnboardingStore);

  useEffect(() => {
    // Read sessionStorage only after the first client render, so it matches
    // the server HTML (both render the empty, un-hydrated state).
    let cancelled = false;
    void Promise.resolve(store.persist.rehydrate()).then(() => {
      if (!cancelled) store.setState({ hasHydrated: true });
    });
    return () => {
      cancelled = true;
    };
  }, [store]);

  return (
    <OnboardingStoreContext.Provider value={store}>
      {children}
    </OnboardingStoreContext.Provider>
  );
}

/** The raw store, for imperative reads (getState) in event handlers. */
export function useOnboardingStoreApi(): OnboardingStore {
  const store = useContext(OnboardingStoreContext);
  if (!store) {
    throw new Error(
      "useOnboardingStore must be used inside <OnboardingStoreProvider>",
    );
  }
  return store;
}

/**
 * Subscribe to a slice of the store. Keep selectors narrow, and wrap any
 * selector that builds a new object or array in `useShallow`, so the
 * component re-renders only when the selected values change.
 */
export function useOnboardingStore<T>(
  selector: (state: OnboardingState) => T,
): T {
  return useStore(useOnboardingStoreApi(), selector);
}

export const useHasHydrated = () =>
  useOnboardingStore((s) => s.hasHydrated);
