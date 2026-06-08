import Link from "next/link";
import Image from "next/image";
import { Window } from "@/components/chrome/Window";
import { Sticker } from "@/components/chrome/Sticker";
import { Button } from "@/components/chrome/Button";
import { Mascot } from "@/components/chrome/Mascot";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";

export default async function MatchesPage() {
  const user = (await getCurrentUser())!;
  const membership = await getActiveCouple(user.id);
  if (!membership) {
    return (
      <Window icon="❤" title="Matches.app" variant="coral">
        <p className="font-sans text-[14px] text-ink">Pair up first to start matching.</p>
      </Window>
    );
  }
  const supabase = await createClient();
  const { data: matches } = await supabase
    .from("matches")
    .select(
      "id, status, matched_at, listing:listings(id, title, address, postcode, price_pcm, bedrooms, photos, sources:listing_sources(source, source_url))",
    )
    .eq("couple_id", membership.couple_id)
    .order("matched_at", { ascending: false });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[12px] text-warm-amber/80">/desk/matches/</div>
          <h1 className="font-display text-[28px] font-bold text-cream leading-tight mt-1">
            Flats you both said yes to.
          </h1>
          <p className="font-mono text-[12px] text-cream/60 mt-1">
            Open a match room to take notes, drop photos, agree a viewing time.
          </p>
        </div>
        <Mascot mood={(matches?.length ?? 0) > 0 ? "match" : "neutral"} size={64} />
      </div>

      {matches && matches.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {matches.map((m) => {
            const listing = m.listing as unknown as {
              id: string;
              title: string | null;
              address: string | null;
              postcode: string | null;
              price_pcm: number;
              bedrooms: number | null;
              photos: string[] | null;
              sources: { source: string; source_url: string }[] | null;
            } | null;
            if (!listing) return null;
            const photo = (listing.photos ?? []).find(Boolean);
            return (
              <Link key={m.id} href={`/desk/matches/${m.id}`} className="block">
                <Window
                  icon="❤"
                  title={listing.address?.slice(0, 32) ?? listing.title?.slice(0, 32) ?? "Match"}
                  variant="amber"
                  contentClassName="p-0"
                >
                  {photo ? (
                    <div className="relative aspect-[4/3] bg-deep-indigo">
                      <Image
                        src={photo}
                        alt={listing.address ?? "Match"}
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
                        {listing.bedrooms ?? "?"} bed · {listing.postcode ?? "—"}
                      </div>
                    </div>
                    <div className="mt-1 text-[13px] truncate">{listing.address ?? listing.title ?? "—"}</div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-ink/60">
                        {m.status}
                      </span>
                      <Button variant="amber" size="sm">Open →</Button>
                    </div>
                  </div>
                </Window>
              </Link>
            );
          })}
        </div>
      ) : (
        <Window icon="🪹" title="No matches yet">
          <div className="space-y-3 text-ink">
            <p className="font-display text-[18px] font-bold">No matches yet.</p>
            <p className="font-sans text-[14px]">
              Both of you need to swipe right on the same flat. Then this fills up like Pokémon cards.
            </p>
            <Sticker variant="amber" rotate={-1.5} className="max-w-[420px]">
              Tip: super-likes also count. Use them on the genuinely great ones — they fast-track the partner&rsquo;s attention.
            </Sticker>
          </div>
        </Window>
      )}
    </div>
  );
}
