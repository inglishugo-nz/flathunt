/**
 * Commute layer: wires the couple's pins to the TravelTime matrix API,
 * with listing_pin_times as a lazy cache so we only pay for each
 * (listing, pin) pair once.
 *
 * Degrades gracefully: no TravelTime keys = cache-only results plus
 * `configured: false` so the UI can say the commute filter is asleep.
 * API failures never throw out of here; we log and return partials.
 */

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { timeFilterFromPin } from "@/lib/traveltime/client";

export type CommutePin = {
  id: string;
  label: string;
  mode: "transit" | "walk" | "cycle" | "driving";
  max_minutes: number;
};

export type CommuteTime = {
  pinId: string;
  label: string;
  minutes: number;
  maxMinutes: number;
};

export type CommuteResult = {
  /** TravelTime keys present. False = cache-only, deck shows everything. */
  configured: boolean;
  /** The couple's active pins (empty array = no commute layer at all). */
  pins: CommutePin[];
  /** listingId -> known times, sorted ascending. Missing key = no data. */
  times: Record<string, CommuteTime[]>;
};

/** Only compute fresh times for the listings about to be served. */
const MAX_API_LISTINGS = 30;

/**
 * Ask TravelTime for a window beyond each pin's budget so "5 minutes over"
 * is a number we can show (and cache), not a silent miss. The time-filter
 * endpoint only returns destinations within `travel_time`, so querying at
 * exactly max_minutes would make every over-budget flat indistinguishable
 * from unreachable.
 */
const OVER_BUDGET_WINDOW_MINUTES = 30;
const TRAVELTIME_MAX_MINUTES = 240; // API cap is 4 hours

export async function getCommuteTimes(
  coupleId: string,
  listingIds: string[],
): Promise<CommuteResult> {
  const configured = !!(process.env.TRAVELTIME_APP_ID && process.env.TRAVELTIME_API_KEY);
  const supabase = await createClient();

  const { data: pinRows } = await supabase
    .from("pins")
    .select("id, label, lat, lng, mode, max_minutes")
    .eq("couple_id", coupleId)
    .is("deleted_at", null);

  const pins = (pinRows ?? []) as Array<CommutePin & { lat: number; lng: number }>;
  if (pins.length === 0 || listingIds.length === 0) {
    return { configured, pins, times: {} };
  }

  // 1. Cache first. RLS allows couple members to read these rows.
  const known = new Map<string, number>(); // `${listingId}:${pinId}` -> minutes
  const { data: cached } = await supabase
    .from("listing_pin_times")
    .select("listing_id, pin_id, minutes")
    .in("listing_id", listingIds)
    .in(
      "pin_id",
      pins.map((p) => p.id),
    );
  for (const row of cached ?? []) {
    known.set(`${row.listing_id}:${row.pin_id}`, row.minutes);
  }

  // 2. Compute misses, but only when keys exist and only for the first
  //    MAX_API_LISTINGS listings (the ones about to be served).
  if (configured) {
    const candidateIds = listingIds
      .slice(0, MAX_API_LISTINGS)
      .filter((id) => pins.some((p) => !known.has(`${id}:${p.id}`)));

    if (candidateIds.length > 0) {
      const { data: coords } = await supabase
        .from("listings")
        .select("id, lat, lng")
        .in("id", candidateIds);
      const located = (coords ?? []).filter(
        (l): l is { id: string; lat: number; lng: number } => l.lat != null && l.lng != null,
      );

      const freshRows: Array<{ listing_id: string; pin_id: string; minutes: number; mode: string }> = [];

      for (const pin of pins) {
        const destinations = located
          .filter((l) => !known.has(`${l.id}:${pin.id}`))
          .map((l) => ({ id: l.id, lat: l.lat, lng: l.lng }));
        if (destinations.length === 0) continue;

        try {
          const results = await timeFilterFromPin({
            pin: {
              lat: pin.lat,
              lng: pin.lng,
              mode: pin.mode,
              maxMinutes: Math.min(
                pin.max_minutes + OVER_BUDGET_WINDOW_MINUTES,
                TRAVELTIME_MAX_MINUTES,
              ),
            },
            destinations,
          });
          for (const r of results) {
            if (r.minutes == null) continue; // unreachable within window: leave unknown
            known.set(`${r.id}:${pin.id}`, r.minutes);
            freshRows.push({
              listing_id: r.id,
              pin_id: pin.id,
              minutes: r.minutes,
              mode: pin.mode,
            });
          }
        } catch (err) {
          console.error(`[commute] TravelTime time-filter failed for pin "${pin.label}":`, err);
          // Partial results are fine; keep going with the next pin.
        }
      }

      // 3. Write fresh results back to the cache. The listing_pin_times RLS
      //    policy is select-only for couple members, so writes go through the
      //    service-role client. If that env is missing we just skip caching.
      if (freshRows.length > 0) {
        try {
          const admin = createAdminClient();
          const { error } = await admin
            .from("listing_pin_times")
            .upsert(freshRows, { onConflict: "listing_id,pin_id" });
          if (error) console.error("[commute] cache upsert failed:", error.message);
        } catch (err) {
          console.error("[commute] cache upsert skipped:", err);
        }
      }
    }
  }

  // 4. Assemble per-listing results, smallest commute first.
  const times: Record<string, CommuteTime[]> = {};
  for (const listingId of listingIds) {
    const entries: CommuteTime[] = [];
    for (const pin of pins) {
      const minutes = known.get(`${listingId}:${pin.id}`);
      if (minutes == null) continue;
      entries.push({ pinId: pin.id, label: pin.label, minutes, maxMinutes: pin.max_minutes });
    }
    if (entries.length > 0) {
      entries.sort((a, b) => a.minutes - b.minutes);
      times[listingId] = entries;
    }
  }

  return {
    configured,
    pins: pins.map(({ id, label, mode, max_minutes }) => ({ id, label, mode, max_minutes })),
    times,
  };
}
