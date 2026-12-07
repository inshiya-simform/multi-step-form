import { Card, CardContent, CardHeader } from "@/components/ui/card";

/** Rendered on the server and until sessionStorage has been read. */
export function StepSkeleton() {
  return (
    <Card aria-busy="true" aria-label="Loading">
      <CardHeader>
        <div className="h-6 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
      </CardHeader>
      <CardContent className="space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
            <div className="h-9 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
