import { Window } from "@/components/chrome/Window";
import { Sticker } from "@/components/chrome/Sticker";
import { ManualImportPanel } from "@/components/deck/ManualImportPanel";
import { SwipeDeck } from "@/components/deck/SwipeDeck";
import { Mascot } from "@/components/chrome/Mascot";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";

export default async function DeckPage() {
  const user = (await getCurrentUser())!;
  const membership = await getActiveCouple(user.id);
  if (!membership) {
    return (
      <Window icon="⚠" title="Pair up first" variant="coral">
        <p className="font-sans text-[14px] text-ink">
          The deck is shared between you and your partner. Head back to the desktop and create or join a couple.
        </p>
      </Window>
    );
  }

  const supabase = await createClient();

  // Listings the current user hasn't yet swiped on, status = live.
  const { data: alreadySwiped } = await supabase
    .from("swipes")
    .select("listing_id")
    .eq("couple_id", membership.couple_id)
    .eq("user_id", user.id);
  const swipedIds = new Set((alreadySwiped ?? []).map((r) => r.listing_id));

  const { data: candidates } = await supabase
    .from("listings")
    .select(
      "id, title, address, postcode, price_pcm, bedrooms, bathrooms, property_type, photos, sources:listing_sources(source, source_url)",
    )
    .eq("status", "live")
    .order("first_seen_at", { ascending: false })
    .limit(60);

  const deck = (candidates ?? []).filter((l) => !swipedIds.has(l.id));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[12px] text-warm-amber/80">/desk/deck/</div>
          <h1 className="font-display text-[28px] font-bold text-cream leading-tight mt-1">
            Swipe through some real flats.
          </h1>
          <p className="font-mono text-[12px] text-cream/60 mt-1">
            ← left = no, → right = yes, ↑ super = both. When your partner also swipes right, it&rsquo;s a match.
          </p>
        </div>
        <Mascot mood={deck.length > 0 ? "judging" : "tired"} size={64} />
      </div>

      <ManualImportPanel />

      {deck.length > 0 ? (
        <SwipeDeck listings={deck} coupleId={membership.couple_id} userId={user.id} />
      ) : (
        <Window icon="🪹" title="Empty deck">
          <div className="space-y-3 text-ink">
            <p className="font-display text-[20px] font-bold">No flats yet. London is testing your patience.</p>
            <p className="font-sans text-[14px]">
              Two ways forward:
            </p>
            <ol className="font-sans text-[14px] list-decimal list-inside space-y-1.5 pl-1">
              <li>Paste a Rightmove/Zoopla/OpenRent URL above to import a single flat right now (Phase 3 demo path).</li>
              <li>Wait for the daily cron scraper to run. Live scrapers need <code className="bg-warm-amber/30 px-1 font-mono">APIFY_TOKEN</code> plus an Apify actor and webhook configured (see DEPLOY.md).</li>
            </ol>
            <Sticker variant="amber" rotate={-1} className="max-w-[420px]">
              No flats in your deck = you&rsquo;ve either swiped them all or scrapers haven&rsquo;t run yet. Both are temporary.
            </Sticker>
          </div>
        </Window>
      )}
    </div>
  );
}
