"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/chrome/Button";
import { leaveCouple } from "@/lib/actions/couples";

/**
 * Leaving a couple is destructive (your membership row is deleted and you
 * lose access to the couple's pins, swipes, and matches), so it sits
 * behind an explicit confirm step.
 */
export function LeaveCoupleButton() {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  if (!confirming) {
    return (
      <Button type="button" variant="default" size="sm" onClick={() => setConfirming(true)}>
        Leave couple…
      </Button>
    );
  }

  return (
    <div className="space-y-2">
      <p className="font-mono text-[12px] text-ink/80">
        You sure? You lose access to your shared pins, swipes, and matches.
        This is the flat-hunt equivalent of moving back in with your parents.
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="coral"
          size="sm"
          disabled={pending}
          onClick={() => start(async () => leaveCouple())}
        >
          {pending ? "Leaving…" : "Yes, leave"}
        </Button>
        <Button type="button" variant="default" size="sm" onClick={() => setConfirming(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
