import Link from "next/link";
import Image from "next/image";
import { Window } from "@/components/chrome/Window";
import { Sticker } from "@/components/chrome/Sticker";
import { Button } from "@/components/chrome/Button";
import { Mascot } from "@/components/chrome/Mascot";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";

type ListingLite = {
  id: string;
  title: string | null;
  address: string | null;
  postcode: string | null;
  price_pcm: number;
  bedrooms: number | null;
  photos: string[] | null;
};

export default async function ShortlistPage() {
  const user = (await getCurrentUser())!;
  const membership = await getActiveCouple(user.id);
  if (!membership) {
    return (
      <Window icon="🗂" title="Shortlist.exe" variant="sky">
        <p className="font-sans text-[14px] text-ink">Pair up first. A shortlist of one is just a list.</p>
      </Window>
    );
  }
  const supabase = await createClient();
  const coupleId = membership.couple_id;

  // 1. Matched listings (both swiped right).
  const { data: matchRows } = await supabase
    .from("matches")
    .select("id, status, listing:listings(id, title, address, postcode, price_pcm, bedrooms, photos)")
    .eq("couple_id", coupleId)
    .neq("status", "dead")
    .order("matched_at", { ascending: false });
  const matches = (matchRows ?? [])
    .map((m) => ({
      matchId: m.id as string,
      status: m.status as string,
      listing: (Array.isArray(m.listing) ? m.listing[0] : m.listing) as ListingLite | null,
    }))
    .filter((m) => m.listing);
  const matchedListingIds = new Set(matches.map((m) => m.listing!.id));

  // 2. Your pending likes: right/super swipes with no match yet. Only you see these.
  const { data: mySwipes } = await supabase
    .from("swipes")
    .select("listing_id, direction")
    .eq("couple_id", coupleId)
    .eq("user_id", user.id)
    .in("direction", ["right", "super"])
    .order("created_at", { ascending: false });
  const pendingSwipes = (mySwipes ?? []).filter((s) => !matchedListingIds.has(s.listing_id));

  // 3. Comment counts per listing for this couple. Any commented listing is a
  //    deliberate share: both partners see it under open discussions.
  const { data: commentRows } = await supabase
    .from("listing_comments")
    .select("listing_id")
    .eq("couple_id", coupleId);
  const commentCounts = new Map<string, number>();
  for (const c of commentRows ?? []) {
    commentCounts.set(c.listing_id, (commentCounts.get(c.listing_id) ?? 0) + 1);
  }

  const pendingIds = pendingSwipes.map((s) => s.listing_id);
  const discussedIds = [...commentCounts.keys()].filter(
    (id) => !matchedListingIds.has(id) && !pendingIds.includes(id),
  );

  // Fetch listing details for pending + discussed in one query.
  const extraIds = [...new Set([...pendingIds, ...discussedIds])];
  const listingById = new Map<string, ListingLite>();
  if (extraIds.length > 0) {
    const { data: extraListings } = await supabase
      .from("listings")
      .select("id, title, address, postcode, price_pcm, bedrooms, photos")
      .in("id", extraIds);
    for (const l of extraListings ?? []) listingById.set(l.id, l as ListingLite);
  }

  const superIds = new Set(pendingSwipes.filter((s) => s.direction === "super").map((s) => s.listing_id));
  const pending = pendingIds.map((id) => listingById.get(id)).filter(Boolean) as ListingLite[];
  const discussed = discussedIds.map((id) => listingById.get(id)).filter(Boolean) as ListingLite[];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[12px] text-warm-amber/80">/desk/shortlist/</div>
          <h1 className="font-display text-[28px] font-bold text-cream leading-tight mt-1">
            The unsure pile.
          </h1>
          <p className="font-mono text-[12px] text-cream/60 mt-1">
            Matched flats, your pending likes, and anything either of you chose to bring up.
          </p>
        </div>
        <Mascot mood="judging" size={64} />
      </div>

      {/* MATCHED */}
      <section className="space-y-3">
        <h2 className="font-mono text-[12px] uppercase tracking-wider text-cream/70">
          matched <span className="text-warm-amber">({matches.length})</span>
        </h2>
        {matches.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {matches.map((m) => (
              <ShortlistCard
                key={m.matchId}
                listing={m.listing!}
                href={`/desk/matches/${m.matchId}`}
                icon="❤"
                commentCount={commentCounts.get(m.listing!.id) ?? 0}
                footer={m.status}
                cta="Match room →"
              />
            ))}
          </div>
        ) : (
          <p className="font-mono text-[12px] text-cream/50">
            no matches yet. discussion for matched flats lives in the match room.
          </p>
        )}
      </section>

      {/* YOUR PENDING LIKES */}
      <section className="space-y-3">
        <h2 className="font-mono text-[12px] uppercase tracking-wider text-cream/70">
          your pending likes <span className="text-warm-amber">({pending.length})</span>
          <span className="normal-case tracking-normal text-cream/40"> · only you can see this list</span>
        </h2>
        {pending.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pending.map((l) => (
              <ShortlistCard
                key={l.id}
                listing={l}
                href={`/desk/shortlist/${l.id}`}
                icon={superIds.has(l.id) ? "★" : "👍"}
                commentCount={commentCounts.get(l.id) ?? 0}
                footer={superIds.has(l.id) ? "★ super-liked" : "liked"}
                cta="discuss →"
              />
            ))}
          </div>
        ) : (
          <p className="font-mono text-[12px] text-cream/50">
            nothing pending. every flat you liked has either matched or is still loading karma.
          </p>
        )}
      </section>

      {/* OPEN DISCUSSIONS */}
      <section className="space-y-3">
        <h2 className="font-mono text-[12px] uppercase tracking-wider text-cream/70">
          open discussions <span className="text-warm-amber">({discussed.length})</span>
          <span className="normal-case tracking-normal text-cream/40"> · both of you see these</span>
        </h2>
        {discussed.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {discussed.map((l) => (
              <ShortlistCard
                key={l.id}
                listing={l}
                href={`/desk/shortlist/${l.id}`}
                icon="💬"
                commentCount={commentCounts.get(l.id) ?? 0}
                footer="in discussion"
                cta="open thread →"
              />
            ))}
          </div>
        ) : (
          <Sticker variant="sky" rotate={-1} className="max-w-[460px]">
            No open discussions. Commenting on a flat shares it with your partner
            (the comment, not your swipe). That&rsquo;s how the unsure pile fills up.
          </Sticker>
        )}
      </section>
    </div>
  );
}

function ShortlistCard({
  listing,
  href,
  icon,
  commentCount,
  footer,
  cta,
}: {
  listing: ListingLite;
  href: string;
  icon: string;
  commentCount: number;
  footer: string;
  cta: string;
}) {
  const photo = (listing.photos ?? []).find(Boolean);
  return (
    <Link href={href} className="block">
      <Window
        icon={icon}
        title={listing.address?.slice(0, 32) ?? listing.title?.slice(0, 32) ?? "Listing"}
        variant="sky"
        contentClassName="p-0"
      >
        {photo ? (
          <div className="relative aspect-[4/3] bg-deep-indigo">
            <Image
              src={photo}
              alt={listing.address ?? "Listing"}
              fill
              sizes="(max-width: 768px) 100vw, 360px"
              className="object-cover"
            />
          </div>
        ) : (
          <div className="aspect-[4/3] bg-deep-indigo flex items-center justify-center text-cream/40 font-mono text-[12px]">
            no photo on file
          </div>
        )}
        <div className="bg-window-grey p-3 text-ink">
          <div className="flex items-baseline justify-between">
            <div className="font-display text-[18px] font-bold">
              {formatPrice(listing.price_pcm)}<span className="text-[12px] font-mono">/mo</span>
            </div>
            <div className="font-mono text-[11px] text-ink/70">
              {listing.bedrooms ?? "?"} bed · {listing.postcode ?? "?"}
            </div>
          </div>
          <div className="mt-1 text-[13px] truncate">{listing.address ?? listing.title ?? "?"}</div>
          <div className="mt-2 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink/60">
              {footer}{commentCount > 0 ? ` · 💬 ${commentCount}` : ""}
            </span>
            <Button variant="amber" size="sm">{cta}</Button>
          </div>
        </div>
      </Window>
    </Link>
  );
}
