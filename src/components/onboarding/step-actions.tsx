import { Button } from "@/components/ui/button";
import { CardFooter } from "@/components/ui/card";

/**
 * Pressing a button blurs the focused input first. With `mode: "onTouched"`
 * that blur can render a field error, which shifts these buttons down between
 * mousedown and mouseup, and the browser drops the click (seen in e2e: Back
 * needed two clicks). Preventing the mousedown default keeps focus (so no
 * blur and no shift) and doesn't affect keyboard activation.
 */
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

export function StepActions({
  onBack,
  nextLabel = "Next",
}: {
  onBack?: () => void;
  nextLabel?: string;
}) {
  return (
    <CardFooter className="justify-between">
      <Button
        type="button"
        variant="outline"
        onMouseDown={keepFocus}
        onClick={onBack}
        disabled={!onBack}
      >
        Back
      </Button>
      <Button type="submit" onMouseDown={keepFocus}>
        {nextLabel}
      </Button>
    </CardFooter>
  );
}
