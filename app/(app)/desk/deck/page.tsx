import Link from "next/link";
import { Window } from "@/components/chrome/Window";
import { Sticker } from "@/components/chrome/Sticker";
import { ManualImportPanel } from "@/components/deck/ManualImportPanel";
import { SwipeDeck } from "@/components/deck/SwipeDeck";
import { Mascot } from "@/components/chrome/Mascot";
import { getCommuteTimes } from "@/lib/commute";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";

type Criteria = {
  min_bedrooms: number | null;
  max_bedrooms: number | null;
  min_rent_pcm: number | null;
  max_rent_pcm: number | null;
  property_types: string[] | null;
};

type Candidate = {
  id: string;
  title: string | null;
  address: string | null;
  postcode: string | null;
  price_pcm: number;
  bedrooms: number | null;
  bathrooms: number | null;
  property_type: string | null;
  photos: string[] | null;
  sources?: { source: string; source_url: string }[] | null;
};

function matchesCriteria(l: Candidate, c: Criteria | null): boolean {
  if (!c) return true;
  if (c.min_rent_pcm != null && l.price_pcm < c.min_rent_pcm) return false;
  if (c.max_rent_pcm != null && l.price_pcm > c.max_rent_pcm) return false;
  // Unknown bedrooms / property type pass: never hide a flat over missing data.
  if (l.bedrooms != null) {
    if (c.min_bedrooms != null && l.bedrooms < c.min_bedrooms) return false;
    if (c.max_bedrooms != null && l.bedrooms > c.max_bedrooms) return false;
  }
  if (l.property_type != null && c.property_types && c.property_types.length > 0) {
    const wanted = c.property_types.map((t) => t.toLowerCase());
    if (!wanted.includes(l.property_type.toLowerCase())) return false;
  }
  return true;
}

function criteriaSummary(c: Criteria): string {
  const parts: string[] = [];
  const fmt = (n: number) => `£${n.toLocaleString("en-GB")}`;
  if (c.min_rent_pcm != null && c.max_rent_pcm != null) parts.push(`${fmt(c.min_rent_pcm)}-${fmt(c.max_rent_pcm)}`);
  else if (c.max_rent_pcm != null) parts.push(`up to ${fmt(c.max_rent_pcm)}`);
  else if (c.min_rent_pcm != null) parts.push(`from ${fmt(c.min_rent_pcm)}`);
  if (c.min_bedrooms != null && c.max_bedrooms != null) {
    parts.push(c.min_bedrooms === c.max_bedrooms ? `${c.min_bedrooms} bed${c.min_bedrooms === 1 ? "" : "s"}` : `${c.min_bedrooms}-${c.max_bedrooms} beds`);
  } else if (c.min_bedrooms != null) parts.push(`${c.min_bedrooms}+ beds`);
  else if (c.max_bedrooms != null) parts.push(`up to ${c.max_bedrooms} beds`);
  if (c.property_types && c.property_types.length > 0) parts.push(c.property_types.join("/"));
  return parts.join(" · ");
}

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

  const { data: criteriaRow } = await supabase
    .from("criteria")
    .select("min_bedrooms, max_bedrooms, min_rent_pcm, max_rent_pcm, property_types")
    .eq("couple_id", membership.couple_id)
    .maybeSingle();
  const criteria = (criteriaRow ?? null) as Criteria | null;

  const unswiped = ((candidates ?? []) as Candidate[]).filter((l) => !swipedIds.has(l.id));
  const withinCriteria = unswiped.filter((l) => matchesCriteria(l, criteria));

  // Commute layer: cache-first travel times for the cards about to be served.
  // Unknown time = pass. We only hide a flat when we KNOW it busts a budget.
  const commute = await getCommuteTimes(
    membership.couple_id,
    withinCriteria.map((l) => l.id),
  );
  const deck = withinCriteria.filter((l) => {
    const times = commute.times[l.id];
    return !times || times.every((t) => t.minutes <= t.maxMinutes);
  });

  const killedByFilters = deck.length === 0 && unswiped.length > 0;
  const filterStrip = criteria ? criteriaSummary(criteria) : "";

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

      {filterStrip && (
        <div className="font-mono text-[12px] text-cream/70">
          filters: {filterStrip}{" "}
          <Link href="/welcome" className="text-warm-amber underline underline-offset-2 hover:text-warm-amber-2">
            edit
          </Link>
        </div>
      )}

      {!commute.configured && commute.pins.length > 0 && (
        <Sticker variant="sky" rotate={1} className="max-w-[420px]">
          Commute filter is asleep: add TravelTime keys to wake it. The deck shows everything for now.
        </Sticker>
      )}

      {deck.length > 0 ? (
        <SwipeDeck
          listings={deck}
          coupleId={membership.couple_id}
          userId={user.id}
          commuteTimes={commute.times}
        />
      ) : killedByFilters ? (
        <Window icon="🥀" title="Empty deck: filters at work">
          <div className="space-y-3 text-ink">
            <p className="font-display text-[20px] font-bold">
              Your filters killed everything. London is rough but not THIS rough.
            </p>
            <p className="font-sans text-[14px]">
              {unswiped.length} live flat{unswiped.length === 1 ? "" : "s"} exist{unswiped.length === 1 ? "s" : ""} right now, and your
              budget, bedroom count or commute budgets vetoed every single one.
            </p>
            <p className="font-sans text-[14px]">
              <Link href="/welcome" className="font-mono text-[13px] text-warm-amber-2 underline underline-offset-2">
                → loosen your filters
              </Link>{" "}
              or stretch a pin&rsquo;s minutes on the{" "}
              <Link href="/desk/setup/pins" className="font-mono text-[13px] text-warm-amber-2 underline underline-offset-2">
                pins map
              </Link>
              .
            </p>
          </div>
        </Window>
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
