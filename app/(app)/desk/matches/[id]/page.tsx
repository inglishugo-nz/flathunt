import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Window } from "@/components/chrome/Window";
import { Sticker } from "@/components/chrome/Sticker";
import { Mascot } from "@/components/chrome/Mascot";
import { MatchNotes } from "@/components/match/MatchNotes";
import { ViewingPanel } from "@/components/match/ViewingPanel";
import { MatchStatusButtons } from "@/components/match/MatchStatusButtons";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";

export default async function MatchRoom({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = (await getCurrentUser())!;
  const membership = await getActiveCouple(user.id);
  if (!membership) notFound();
  const supabase = await createClient();

  const { data: match } = await supabase
    .from("matches")
    .select(
      "id, status, matched_at, couple_id, listing:listings(id, title, description, address, postcode, price_pcm, bedrooms, bathrooms, property_type, photos, agent_name, sources:listing_sources(source, source_url))",
    )
    .eq("id", id)
    .eq("couple_id", membership.couple_id)
    .maybeSingle();
  if (!match) notFound();

  const listing = match.listing as unknown as {
    id: string;
    title: string | null;
    description: string | null;
    address: string | null;
    postcode: string | null;
    price_pcm: number;
    bedrooms: number | null;
    bathrooms: number | null;
    property_type: string | null;
    photos: string[] | null;
    agent_name: string | null;
    sources: { source: string; source_url: string }[] | null;
  };

  const notesQuery = await supabase
    .from("match_notes")
    .select("id, body, created_at, user_id")
    .eq("match_id", match.id)
    .order("created_at", { ascending: true });
  const notes = (notesQuery.data ?? []) as Array<{
    id: string;
    body: string;
    created_at: string;
    user_id: string;
  }>;

  // Profile map for both partners, keyed by user_id, so note bubbles
  // (including realtime inserts) always have a name and avatar.
  const { data: memberRows } = await supabase
    .from("couple_members")
    .select("user_id, profile:profiles(display_name, email, avatar_url)")
    .eq("couple_id", membership.couple_id);
  const profiles: Record<
    string,
    { display_name: string | null; email: string | null; avatar_url: string | null }
  > = {};
  for (const m of memberRows ?? []) {
    const p = Array.isArray(m.profile) ? (m.profile[0] ?? null) : (m.profile ?? null);
    if (p) profiles[m.user_id] = p;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link href="/desk/matches" className="font-mono text-[12px] text-cream/60 hover:text-warm-amber">
          ← all matches
        </Link>
        <MatchStatusButtons matchId={match.id} current={match.status as "new" | "viewed" | "shortlisted" | "booked" | "dead"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Window icon="🏠" title={listing.address?.slice(0, 56) ?? listing.title?.slice(0, 56) ?? "Match"} variant="amber" contentClassName="p-0">
          {listing.photos && listing.photos.length > 0 ? (
            <div className="grid grid-cols-2 gap-1 bg-deep-indigo">
              {listing.photos.slice(0, 4).map((src, i) => (
                <div key={i} className="relative aspect-[4/3]">
                  <Image src={src} alt={`photo ${i + 1}`} fill sizes="(max-width: 768px) 50vw, 360px" className="object-cover" />
                </div>
              ))}
            </div>
          ) : (
            <div className="aspect-[16/7] bg-deep-indigo flex items-center justify-center text-cream/40 font-mono">
              no photos on file
            </div>
          )}
          <div className="bg-window-grey p-4 text-ink space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="font-display text-[28px] font-bold">
                {formatPrice(listing.price_pcm)}<span className="text-[14px] font-mono">/mo</span>
              </div>
              <div className="font-mono text-[12px] text-ink/70">
                {listing.bedrooms ?? "?"} bed
                {listing.bathrooms ? ` · ${listing.bathrooms} bath` : ""}
                {listing.property_type ? ` · ${listing.property_type}` : ""}
                {" · "}{listing.postcode ?? "?"}
              </div>
            </div>
            <div className="font-sans text-[14px]">{listing.address ?? listing.title ?? "address unknown"}</div>
            {listing.description && (
              <div className="border-l-4 border-warm-amber bg-cream/60 p-3 font-sans text-[13px] leading-relaxed text-ink/85 whitespace-pre-line">
                {listing.description.slice(0, 600)}{listing.description.length > 600 ? "…" : ""}
              </div>
            )}
            {listing.sources && listing.sources.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {listing.sources.map((s) => (
                  <a
                    key={s.source_url}
                    href={s.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="chrome-bevel inline-flex bg-warm-amber/30 px-2 py-1 font-mono text-[11px] text-ink hover:bg-warm-amber"
                  >
                    {s.source} ↗
                  </a>
                ))}
              </div>
            )}
            {listing.agent_name && (
              <div className="font-mono text-[11px] text-ink/60">Agent: {listing.agent_name}</div>
            )}
          </div>
        </Window>

        <div className="flex flex-col gap-3">
          <Window icon="📝" title="MatchNotes.txt" status="Realtime: your partner sees notes as you type">
            <MatchNotes matchId={match.id} userId={user.id} initialNotes={notes} profiles={profiles} />
          </Window>

          <ViewingPanel
            matchId={match.id}
            address={listing.address ?? listing.postcode ?? listing.title ?? "the property"}
          />

          <Sticker variant="coral" rotate={2}>
            <strong>Pro tip:</strong> log a viewing time and what you both want to ask the agent before you arrive.
          </Sticker>

          <div className="flex items-center gap-3">
            <Mascot mood="match" size={56} />
            <p className="font-mono text-[12px] text-cream/70 leading-snug">
              Pidgey says: agents lie about damp. Always check ceilings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
