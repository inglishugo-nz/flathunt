"use client";

/**
 * Phase 4 — the SOCKS-OFF moment.
 *
 * Subscribes to the couple's `matches` channel via Supabase Realtime.
 * When the Postgres trigger inserts a match (because both partners have
 * a 'right' or 'super' swipe on the same listing_id), Realtime broadcasts
 * the row, this listener picks it up, fetches the listing, and renders
 * the Win-3.1 match modal on both clients.
 *
 * Whichever partner is on the deck page or matches page sees the modal.
 */

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MatchModal, type MatchedListing } from "./MatchModal";

type Props = { coupleId: string; userId: string };

export function MatchListener({ coupleId }: Props) {
  const [matched, setMatched] = useState<MatchedListing | null>(null);
  const seenIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`couple:${coupleId}:matches`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "matches",
          filter: `couple_id=eq.${coupleId}`,
        },
        async (payload) => {
          const row = payload.new as { id: string; listing_id: string };
          if (seenIds.current.has(row.id)) return;
          seenIds.current.add(row.id);
          const { data: listing } = await supabase
            .from("listings")
            .select("id, title, address, postcode, price_pcm, bedrooms, photos")
            .eq("id", row.listing_id)
            .maybeSingle();
          if (listing) setMatched({ matchId: row.id, ...listing });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [coupleId]);

  if (!matched) return null;
  return <MatchModal listing={matched} onClose={() => setMatched(null)} />;
}
