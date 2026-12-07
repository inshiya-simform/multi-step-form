import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Zustand wizard POC</h1>
      <p className="text-muted-foreground">
        A four-step onboarding flow whose state spans several App Router
        routes, held in a per-tree Zustand store and persisted to
        sessionStorage.
      </p>
      <div>
        <Button asChild>
          <Link href="/onboarding/personal">Start onboarding</Link>
        </Button>
      </div>
    </main>
  );
}
