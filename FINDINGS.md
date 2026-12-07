# FINDINGS: Zustand for multi-route wizard state (Next.js 16.5 App Router)

Versions tested: next 16.5.0 (Turbopack), react 19.3.1, zustand 5.1.0,
react-hook-form 7.93.0, zod 4.6.7. Date: 2026-12-07.

## Acceptance criteria: observed results

Verified with a headless Chrome script (Playwright, outside the repo) against
`next dev` and against `next build && next start`, plus `vitest`.

| Criterion | Result | Evidence |
|---|---|---|
| `npm run dev` / `npm run build` pass with Turbopack, no config added | ✅ | All routes prerender as static (○). The only `next.config.ts` content is what `create-next-app` generated (see Gotcha 9). |
| No hydration warnings on any step, including after refresh | ✅ | Hard load + reload of all 5 routes with persisted data: **0 console warnings or errors** in dev. |
| Refresh mid-flow keeps data; a new tab starts empty | ✅ | Reload on step 2 and on review keeps values; a second tab redirects to step 1 with empty fields. |
| Deep link to `/onboarding/review` with empty state → step 1 | ✅ | Also checked for `/preferences`, and for `/review` right after a successful submit. |
| Typing in a field doesn't re-render the step indicator | ✅ (dev) | Typing 12 characters: `StepIndicator` renders = **0**, RHF `Controller` renders = 13 (positive control). Measured with a commit hook in the style of the DevTools hook; worth confirming once by hand in the React DevTools Profiler. It can't be measured on the prod build, where component names are minified. |
| `npx vitest run` | ✅ | 22 tests: store outside React, isolation per factory, persistence/rehydration, `getFirstIncompleteStep`, `canAccessStep`, server validation helper. |

Also verified: validation blocks Next; Back saves invalid partial values;
pending state on Submit; the server rejects a tampered or invalid payload and
the UI links to the failing step; success → toast, `sessionStorage` key removed,
`/success`.

## What worked

- **The factory + Context pattern is small and clear.** The whole store layer
  (store, provider, steps, guards) is ~270 lines including comments. The same
  factory serves the app (one store per tree) and tests (one store per test),
  with no mocking or reset hacks.
- **The vanilla store is testable without React.** `createStore` + `getState()`
  /`setState()` cover every action in plain Node. `persist` takes an injectable
  `StateStorage`, so tests also exercise rehydration (a "refresh" simulated by
  creating a second store on the same storage).
- **Selector granularity does what it promises.** With narrow selectors and
  `useShallow`, components re-render only for the values they read. Combined
  with keeping keystrokes in react-hook-form, the indicator stayed at 0
  re-renders while typing.
- **`getState()` in event handlers.** Forms read initial values and write on
  Next/Back imperatively, without subscribing. Subscriptions are reserved for
  components that display store data (indicator, review).
- **`persist` details are well designed:** `partialize` (data only),
  `version`, `skipHydration`, `rehydrate()` (a promise), `clearStorage()`.
- **Pure guard helpers** (`getFirstIncompleteStep`, `canAccessStep`) live
  beside the store, have no framework dependency, and are trivial to test.
- **One zod module serves client and server.** The per-step schemas feed the
  RHF resolvers, and `validateOnboarding()` (combined schema, errors grouped by
  step) feeds the Server Action.

## Gotchas

### Hydration and persist
1. **`skipHydration` + manual `rehydrate()` is required, and it isn't the
   default.** Without it, `persist` reads `sessionStorage` while the store is
   created on the client, so the first client render differs from the server
   HTML. The cost is a brief skeleton on every hard load: the server can never
   know `sessionStorage` contents. `hasHydrated` must stay out of `partialize`,
   or a refresh restores `true` before rehydration has happened.
2. **`createJSONStorage(() => undefined)` doesn't disable persistence; it
   crashes later.** `createJSONStorage` returns `undefined` (meaning "no
   storage") only when the getter **throws**. Returning `undefined` gets
   wrapped and throws on the first `getItem`. The storage getter therefore
   throws when `window` is undefined (see `store.ts`).
3. **Without storage, persist warns on every `set`** ("Unable to update
   item…"). This doesn't happen in the app (no store writes on the server),
   but it does in Node tests unless a storage is injected. Hence the
   `storage` option on the factory.
4. **`reset()` and the route guard can race.** After a successful submit,
   `reset()` empties `completedSteps`, so the review page's guard redirects
   to step 1, racing `router.push('/success')`. Fix: a `submitted` flag,
   committed with `flushSync` before `reset()`, disables the guard. This is a
   general hazard when guards read the store you're about to clear.
5. **Order for "clear session":** `reset()` (which persist writes to storage
   as an empty state) **then** `persist.clearStorage()` (which removes the
   key). Reversing them leaves an empty-state entry behind.

### Next.js 16.5 specifics (not Zustand, but they shaped the design)
6. **`create-next-app` now enables `cacheComponents` + `partialPrefetching`**,
   which means **routes are hidden with React `<Activity>`, not unmounted**
   (up to 3 kept). Consequences for a wizard:
   - A form that reads the store only in `defaultValues` shows **stale
     values** when its hidden route is shown again (e.g. after `reset()`).
     Fix: `form.reset(fromStore())` in an effect, which re-runs on every show
     (`use-step-form.ts`).
   - Transient page state (server errors, the `submitted` flag) survives
     navigation. Fix: clear it in a `useLayoutEffect` cleanup, which runs on
     hide (`review-step.tsx`).
   - Hidden pages stay in the DOM: IDs come from `useId()` to avoid duplicates.
   - Guards re-run on show because effects re-mount, which is actually useful.
   - The flip side: this is the same "keep state across routes" benefit the
     store provides. For a simple wizard, Activity alone covers in-session
     back/forward. It does **not** cover refresh, new-tab isolation, or
     cross-step reads (review page), which is where the store earns its place.
7. **The dev server logs Server Action arguments in full** (`└─ ƒ
   submitOnboarding({... email, phone ...})`). That defeats PII redaction in
   your own logs, in dev only. It wasn't observed with `next start`.
8. **shadcn's `form` component is now an empty registry entry** in the
   current (radix-nova) style; shadcn replaced it with `Field` + RHF
   `<Controller>`. This POC uses Field (decision recorded during the build).
9. "Zero config" caveat: the scaffold itself writes `next.config.ts` with
   `cacheComponents`, `partialPrefetching`, and a `turbopack.rules` entry for
   `@tailwindcss/turbopack`. Nothing was added on top, and there is no webpack
   config or `--turbopack` flag.
10. **Scaffold peer conflict:** `create-next-app` pins `@types/node@^20`;
    Vitest 5 requires `^22 || >=24`. Bumped to `^22`.
11. Environment-only: a stray `~/pnpm-lock.yaml` makes Next warn about
    the workspace root. Harmless; unrelated to the project.

### Forms / UX (found during e2e)
12. **Blur-validation layout shift swallowed button clicks.** With RHF
    `mode: "onTouched"`, clearing a field and clicking Back blurred the input,
    rendered an error, and moved Back down 28px between mousedown and mouseup,
    so the click never fired. Fix: `onMouseDown={e => e.preventDefault()}` on
    Back/Next. Keyboard use is unaffected.
13. **Back can leave a "complete" step invalid.** Per the spec, Back saves
    without validation. Editing a completed step, clearing a field, and going
    Back keeps the step marked complete with invalid data. The Server Action
    catches it and the review page links back to the step (verified), but
    review shows the invalid data first. Options: un-mark the step when the
    saved draft fails its schema, or validate on the review page before
    enabling Submit.
14. **Edit from review returns you to the linear flow.** After "Edit", Next
    walks forward through the steps instead of returning to review. A
    `?returnTo=review` param would fix it (under `cacheComponents`,
    `useSearchParams` needs a `<Suspense>` boundary).
15. A few `as never` casts in `use-step-form.ts`: zod 4's resolver overloads
    don't resolve against a generic step key. They're cosmetic, but a
    non-generic hook per step would avoid them.

## Compared with Context and Redux for this use case

Comparative points are reasoning from this build, not side-by-side
implementations.

| | Zustand (this POC) | React Context + useReducer | Redux Toolkit |
|---|---|---|---|
| Per-request safety in Next | Factory + Context provider (~50 lines) | Natural: state lives in the provider | Same pattern as Zustand (`makeStore` + `StoreProvider`); RTK documents it |
| Re-render control | Selectors + `useShallow`; verified 0 indicator re-renders while typing | Every consumer re-renders on any value change unless you split contexts or memoize; no selectors | `useSelector` with equality; comparable to Zustand |
| Persistence | Built-in `persist` (`partialize`, `version`, `skipHydration`) | Hand-written effects for load/save + your own hydration gating | `redux-persist` (extra dependency; also needs `PersistGate`-style gating for SSR) |
| Testing outside React | Trivial (vanilla store) | Reducer is testable; the provider wiring isn't | Trivial (store + reducers) |
| Boilerplate | Lowest: one file for state + actions | Low for tiny state, grows with action types | Highest (slices, store, typed hooks), but most structured |
| DevTools / time travel | Optional `devtools` middleware (not used here) | None | Best in class |
| Fit for "a few screens of form drafts" | Good fit | Acceptable at this size; the re-render and persistence cost grows | Works, heavier than needed unless Redux is already in the app |

The hard parts here (hydration timing, Activity-preserved routes, guard vs
reset ordering) are **framework-level**. They'd exist with Context or Redux
too: none of these libraries removes the need for an explicit hydration gate
with `sessionStorage` under SSR.

## Recommendation (go / no-go)

> _To be completed by the reviewer._
>
> Decision: ☐ Go ☐ No-go ☐ Go with conditions
>
> Notes:
