# Zustand wizard POC

A proof of concept that tests whether **Zustand** works well for form/flow
state that spans several routes in a **Next.js App Router** app: a four-step
onboarding wizard persisted to `sessionStorage`.

See [FINDINGS.md](./FINDINGS.md) for results, gotchas, and the comparison
with Context/Redux.

## Stack

| | |
|---|---|
| Framework | Next.js 16.5 (App Router, `src/`), Turbopack (default bundler) |
| State | Zustand 5.1 (`zustand/vanilla` + `persist`) |
| Forms | react-hook-form 7 + zod 4 + `@hookform/resolvers` |
| UI | shadcn/ui (radix-nova style): Field, Input, Select, Checkbox, Button, Card, Progress, Sonner |
| Tests | Vitest 5 (Node environment) |

## Setup

```bash
npm install
npm run dev        # http://localhost:3000 → "Start onboarding"
npm run build      # production build (Turbopack)
npm test           # = npx vitest run
npm run lint
```

Requires Node 22+ (Vitest 5 needs `@types/node` ≥ 22).

## Routes

| Route | What it does |
|---|---|
| `/onboarding/personal` | Full name, email, phone |
| `/onboarding/professional` | Role (select), organization, years of experience |
| `/onboarding/preferences` | Notification channels (checkboxes), language, terms |
| `/onboarding/review` | Read-only summary, an Edit link per section, Submit (Server Action) |
| `/onboarding/success` | Confirmation |
| `/onboarding` | Redirects to step 1 |

## Folder structure

```
src/
├── app/
│   ├── layout.tsx                  # root: <Toaster />
│   └── onboarding/
│       ├── layout.tsx              # <OnboardingStoreProvider> + <StepIndicator>
│       ├── actions.ts              # "use server": submitOnboarding (zod re-validation)
│       ├── page.tsx                # redirect → /onboarding/personal
│       └── {personal,professional,preferences,review,success}/page.tsx
├── components/
│   ├── onboarding/
│   │   ├── use-step-guard.ts       # client route guard (after hydration)
│   │   ├── use-step-form.ts        # RHF + zod, prefill, Next/Back, resync on show
│   │   ├── step-indicator.tsx      # steps + progress bar (narrow useShallow selector)
│   │   ├── {personal,professional,preferences,review}-step.tsx
│   │   ├── step-actions.tsx        # Back / Next
│   │   └── step-skeleton.tsx       # shown on the server and until hydrated
│   └── ui/                         # shadcn components
├── lib/schemas/onboarding.ts       # one zod schema per step + combined + validateOnboarding()
└── stores/onboarding/
    ├── store.ts                    # createOnboardingStore() factory (vanilla + persist)
    ├── provider.tsx                # Context provider, useOnboardingStore(selector), rehydrate
    ├── steps.ts                    # step order, getFirstIncompleteStep(), canAccessStep()
    └── __tests__/store.test.ts
```

## Key patterns

### 1. Store factory + Context, not a global `create()`
`createOnboardingStore()` returns a new vanilla store. `OnboardingStoreProvider`
creates one per mounted tree with `useState(createOnboardingStore)` and passes
it through Context. A module-level store would be a **singleton per server
process**, shared by every request (cross-request state leaks). The factory also
gives each test an isolated store. See the comment at the top of `store.ts`.

### 2. Slices + meta, data-only persistence
State: `personal`, `professional`, `preferences` (partial drafts), plus
`completedSteps` and `currentStep`. Actions: `setStepData(step, data)`,
`markStepComplete(step)`, `goToStep(step)`, `reset()`. The store never
navigates; components own routing. `partialize` persists data only, never
actions or `hasHydrated`.

### 3. Hydration-safe persistence
`persist` with `createJSONStorage(() => sessionStorage)` and
`skipHydration: true`. The server render and the first client render both see
the empty state, which avoids mismatches. The provider then calls
`store.persist.rehydrate()` in an effect and sets `hasHydrated: true`.
Components render a skeleton until then.

### 4. Narrow subscriptions
Components subscribe with `useOnboardingStore(selector)`. Selectors that return
objects use `useShallow`. Forms read their initial values with `getState()`, a
read without a subscription. Keystrokes stay in react-hook-form and reach the
store only on Next/Back, so typing doesn't re-render the step indicator.

### 5. Validation & navigation
- **Next**: zod validation via RHF, then `setStepData` + `markStepComplete`, then push.
- **Back**: `setStepData(getValues())` without validation, then push.
- **Guard**: after hydration, a step whose earlier steps aren't complete
  redirects to `getFirstIncompleteStep()`.
- **Submit**: the Server Action re-validates the full payload with the combined
  schema and returns `{ ok, errors }`, with errors grouped by step. The review
  page links each error to its step.

### 6. Cache Components / Activity awareness
Next 16.5 enables `cacheComponents` by default, so visited routes stay mounted
but hidden (React `<Activity>`) rather than unmounting. Step forms therefore
re-sync from the store each time they become visible, and the review page
clears its transient state on hide. Details in FINDINGS.md.
