"use client";

import Link from "next/link";
import { Sticker } from "@/components/chrome/Sticker";
import { PinMapClient } from "@/components/setup/PinMapClient";
import type { WizardPin } from "./types";

type Props = {
  pins: WizardPin[];
  coupleId: string;
  userId: string;
  mapboxToken: string;
};

export function StepPins({ pins, coupleId, userId, mapboxToken }: Props) {
  return (
    <div className="space-y-4">
      <p className="font-sans text-[14px] text-ink leading-snug">
        Drop pins where your life happens: work, gym, your mate&rsquo;s sofa.
        Each pin gets a max travel time, and the deck only shows flats you can
        actually live from. Click the map to add one.
      </p>

      {mapboxToken && coupleId ? (
        <>
          <div className="chrome-bevel-inset border-2 bg-deep-indigo p-0 overflow-hidden">
            <PinMapClient pins={pins} coupleId={coupleId} userId={userId} mapboxToken={mapboxToken} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[12px] text-ink/70">
              pins so far: <span className="font-bold text-ink">{pins.length}</span>
              {pins.length === 0 ? " (the map is feeling ignored)" : ""}
            </span>
            <span className="font-mono text-[11px] text-ink/50">you can add more later at /desk/setup/pins</span>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          {/* Same graceful fallback as the pins page: no token, no map. */}
          <div className="chrome-bevel-inset border-2 bg-cream px-3 py-3">
            <p className="font-mono text-[13px] text-ink">
              {coupleId
                ? "Map disabled: NEXT_PUBLIC_MAPBOX_TOKEN isn't set. No drama, pins can wait."
                : "Map skipped: couple not created yet. Go back a step."}
            </p>
            <p className="font-mono text-[12px] text-ink/60 mt-1">
              After setup, head to{" "}
              <Link href="/desk/setup/pins" className="font-bold text-deep-indigo underline">
                /desk/setup/pins
              </Link>{" "}
              and drop pins for Work, Gym, and Friends. The deck works without
              them, it&rsquo;s just less clever.
            </p>
          </div>
          <Sticker variant="amber" rotate={-2} className="max-w-[300px]">
            Pro-tip: drop your gym pin <em>last</em>. You&rsquo;ll be honest about how often you go.
          </Sticker>
        </div>
      )}
    </div>
  );
}
