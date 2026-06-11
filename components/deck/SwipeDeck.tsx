"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AnimatePresence } from "framer-motion";
import { Button } from "@/components/chrome/Button";
import { recordSwipe } from "@/lib/actions/listings";
import { SwipeCard, type CommuteChip, type DeckListing } from "./SwipeCard";
import { MatchListener } from "./MatchListener";

export function SwipeDeck({
  listings,
  coupleId,
  userId,
  commuteTimes,
}: {
  listings: DeckListing[];
  coupleId: string;
  userId: string;
  /** listingId -> known travel times (sorted ascending). Missing = no data. */
  commuteTimes?: Record<string, CommuteChip[]>;
}) {
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const router = useRouter();
  const visible = useMemo(() => listings.filter((l) => !removed.has(l.id)).slice(0, 5), [listings, removed]);
  const top = visible[0];

  function handle(direction: "left" | "right" | "super", listingId: string) {
    setRemoved((r) => new Set(r).add(listingId));
    void (async () => {
      const res = await recordSwipe({ listingId, direction });
      if (!res.ok) {
        toast.error(res.error);
      }
      // Refresh in background once we run out of visible cards.
      if (visible.length <= 2) router.refresh();
    })();
  }

  return (
    <div className="flex flex-col gap-4">
      <MatchListener coupleId={coupleId} userId={userId} />
      <div className="relative mx-auto h-[560px] w-full max-w-md">
        <AnimatePresence>
          {visible
            .slice()
            .reverse()
            .map((l, idx) => {
              const positionFromTop = visible.length - 1 - idx;
              return (
                <SwipeCard
                  key={l.id}
                  listing={l}
                  commute={commuteTimes?.[l.id]}
                  positionFromTop={positionFromTop}
                  isTop={positionFromTop === 0}
                  onSwipe={(dir) => handle(dir, l.id)}
                />
              );
            })}
        </AnimatePresence>
        {visible.length === 0 && (
          <div className="chrome-bevel bg-window-grey text-ink h-full flex flex-col items-center justify-center text-center p-6 font-sans">
            <p className="font-display text-[20px] font-bold">No more cards in this batch.</p>
            <p className="text-[13px] mt-2 text-ink/70">Refresh: the scraper might have new ones.</p>
            <Button onClick={() => router.refresh()} className="mt-4" variant="amber">Refresh deck</Button>
          </div>
        )}
      </div>
      {top && (
        <div className="mx-auto flex items-center justify-center gap-3 max-w-md">
          <Button variant="coral" size="lg" onClick={() => handle("left", top.id)}>← NOPE</Button>
          <Button variant="default" size="lg" onClick={() => handle("super", top.id)}>★ SUPER</Button>
          <Button variant="amber" size="lg" onClick={() => handle("right", top.id)}>YES →</Button>
        </div>
      )}
    </div>
  );
}
