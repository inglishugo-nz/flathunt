"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";
import { detectSourceFromUrl, fromOpenRent, fromRightmove, fromZoopla } from "@/lib/apify/normalize";
import { singleShotByUrl } from "@/lib/apify/client";
import { dedupKey } from "@/lib/apify/dedup";

const ManualImportSchema = z.object({
  url: z.string().url(),
});

const RecordSwipeSchema = z.object({
  listingId: z.string().uuid(),
  direction: z.enum(["left", "right", "super"]),
});

/**
 * Manual import: paste a Rightmove/Zoopla/OpenRent URL, we fire a single
 * Apify run, normalise, upsert. Used in phase 3 to prove the pipeline
 * end-to-end before we wire up cron in phase 5.
 */
export async function importListingByUrl(input: z.infer<typeof ManualImportSchema>) {
  const parsed = ManualImportSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid URL." };

  const source = detectSourceFromUrl(parsed.data.url);
  if (!source || source === "manual") {
    return { ok: false as const, error: "URL must be Rightmove, Zoopla, or OpenRent." };
  }

  const actorMap = {
    rightmove: process.env.APIFY_RIGHTMOVE_ACTOR ?? "epctex/rightmove-scraper",
    zoopla: process.env.APIFY_ZOOPLA_ACTOR ?? "azzouzana/zoopla-co-uk-scraper",
    openrent: process.env.APIFY_OPENRENT_ACTOR ?? "",
  } as const;
  const actorId = actorMap[source];
  if (!actorId) {
    return { ok: false as const, error: `No Apify actor configured for ${source}. See .env.example.` };
  }

  if (!process.env.APIFY_TOKEN) {
    return { ok: false as const, error: "APIFY_TOKEN missing — paste a token in .env.local." };
  }

  let items: Record<string, unknown>[];
  try {
    items = (await singleShotByUrl(actorId, parsed.data.url)) as Record<string, unknown>[];
  } catch (e) {
    return { ok: false as const, error: e instanceof Error ? e.message : String(e) };
  }
  if (items.length === 0) return { ok: false as const, error: "Apify returned 0 items." };

  const normaliser = source === "rightmove" ? fromRightmove : source === "zoopla" ? fromZoopla : fromOpenRent;
  const normalised = normaliser(items[0]);
  if (!normalised) return { ok: false as const, error: "Couldn't parse the listing payload." };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("listings")
    .select("id")
    .eq("dedup_key", normalised.listing.dedup_key)
    .maybeSingle();

  let listingId: string;
  if (existing) {
    listingId = existing.id;
    await supabase
      .from("listings")
      .update({ ...normalised.listing, last_seen_at: new Date().toISOString() })
      .eq("id", listingId);
  } else {
    const { data: inserted, error: ierr } = await supabase
      .from("listings")
      .insert(normalised.listing)
      .select("id")
      .single();
    if (ierr || !inserted) return { ok: false as const, error: ierr?.message ?? "Insert failed." };
    listingId = inserted.id;
  }

  for (const src of normalised.sources) {
    await supabase
      .from("listing_sources")
      .upsert({ ...src, listing_id: listingId }, { onConflict: "listing_id,source,source_id" });
  }

  revalidatePath("/desk/deck");
  return { ok: true as const, listingId };
}

export async function recordSwipe(input: z.infer<typeof RecordSwipeSchema>) {
  const parsed = RecordSwipeSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid swipe." };

  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "Not signed in." };
  const membership = await getActiveCouple(user.id);
  if (!membership) return { ok: false as const, error: "No active couple." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("swipes")
    .upsert(
      {
        couple_id: membership.couple_id,
        user_id: user.id,
        listing_id: parsed.data.listingId,
        direction: parsed.data.direction,
      },
      { onConflict: "couple_id,user_id,listing_id" },
    );
  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const };
}

/**
 * Helper: dedup_key recompute (used by tests and manual debugging only).
 */
export async function _dedupKey(input: { postcode: string | null; bedrooms: number | null; price_pcm: number; address: string | null }) {
  return dedupKey(input);
}
