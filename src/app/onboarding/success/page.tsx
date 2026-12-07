import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Done · Onboarding" };

// Fully static: the store was reset before navigating here.
export default function SuccessPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>You&apos;re all set 🎉</CardTitle>
        <CardDescription>
          Your onboarding details were submitted. Your wizard data has been
          cleared from this tab.
        </CardDescription>
      </CardHeader>
      <CardFooter>
        <Button asChild variant="outline">
          <Link href="/onboarding/personal">Start again</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
