import Link from "next/link";
import { Window } from "@/components/chrome/Window";
import { Sticker } from "@/components/chrome/Sticker";
import { Button } from "@/components/chrome/Button";
import { Mascot } from "@/components/chrome/Mascot";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";
import { CoupleInvitePanel } from "@/components/setup/CoupleInvitePanel";
import { CreateCouplePanel } from "@/components/setup/CreateCouplePanel";
import { JoinCouplePanel } from "@/components/setup/JoinCouplePanel";
import { PartnerJoinedToast } from "@/components/setup/PartnerJoinedToast";

export default async function DeskHome() {
  const user = (await getCurrentUser())!;
  const membership = await getActiveCouple(user.id);
  const supabase = await createClient();

  if (!membership) {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        <CreateCouplePanel />
        <JoinCouplePanel />
      </div>
    );
  }

  const couple = membership.couple as {
    id: string;
    name: string | null;
    invite_code: string;
    status: string;
    paired_at: string | null;
  };

  const { data: members } = await supabase
    .from("couple_members")
    .select("user_id, role, joined_at, profile:profiles(display_name, email)")
    .eq("couple_id", couple.id)
    .order("joined_at", { ascending: true });

  const partner = members?.find((m) => m.user_id !== user.id);
  const isPaired = couple.status === "paired" && !!partner;

  const { count: pinCount } = await supabase
    .from("pins")
    .select("id", { count: "exact", head: true })
    .eq("couple_id", couple.id)
    .is("deleted_at", null);

  const { count: matchCount } = await supabase
    .from("matches")
    .select("id", { count: "exact", head: true })
    .eq("couple_id", couple.id)
    .neq("status", "dead");

  return (
    <div className="space-y-6">
      <PartnerJoinedToast coupleId={couple.id} userId={user.id} />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[12px] text-warm-amber/80">
            /home/{user.email?.split("@")[0] ?? "you"}/desktop/
          </div>
          <h1 className="font-display text-[28px] md:text-[36px] font-bold text-cream leading-tight mt-1">
            {couple.name ?? "Your couple"} <span className="scribble">desktop</span>
          </h1>
          <p className="font-mono text-[12px] text-cream/60 mt-1">
            invite code: <span className="text-warm-amber font-bold">{couple.invite_code}</span>
            {isPaired ? " · paired ✓" : " · waiting for partner"}
          </p>
        </div>
        <Mascot mood={isPaired ? "match" : "neutral"} size={64} />
      </div>

      {!isPaired && (
        <CoupleInvitePanel inviteCode={couple.invite_code} />
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <Window icon="📍" title="Setup_Pins.app" status="Drop your work, gym, and pubs">
          <div className="space-y-3">
            <div className="font-display text-[28px] font-bold text-ink leading-none">
              {pinCount ?? 0}
            </div>
            <p className="font-sans text-[13px] text-ink leading-snug">
              pins on the map. Add at least 1 per partner so we can filter listings by commute.
            </p>
            <Link href="/desk/setup/pins">
              <Button variant="amber">Drop pins →</Button>
            </Link>
          </div>
        </Window>

        <Window icon="🃏" title="SwipeDeck.app" status="Tinder-style filtering">
          <div className="space-y-3">
            <div className="font-display text-[28px] font-bold text-ink leading-none">⤡</div>
            <p className="font-sans text-[13px] text-ink leading-snug">
              Swipe through real listings. Right = yes, left = nope, super-like = both.
              {!isPaired && <strong> (Waiting for partner.)</strong>}
            </p>
            <Link href="/desk/deck">
              <Button variant={isPaired ? "amber" : "default"}>Open deck →</Button>
            </Link>
          </div>
        </Window>

        <Window icon="❤" title="Matches.app" variant="coral" status={`${matchCount ?? 0} alive`}>
          <div className="space-y-3">
            <div className="font-display text-[28px] font-bold text-ink leading-none">
              {matchCount ?? 0}
            </div>
            <p className="font-sans text-[13px] text-ink leading-snug">
              flats you both swiped right on. Open the Match Room to take notes and book a viewing.
            </p>
            <Link href="/desk/matches">
              <Button variant="coral">View matches →</Button>
            </Link>
          </div>
        </Window>
      </div>

      {!isPaired && (
        <div className="flex flex-wrap gap-3 mt-2">
          <Sticker variant="amber" rotate={-1.5}>
            Phase 1 demo: open this URL on a different browser/phone, sign in as your partner, and use the
            invite code <strong>{couple.invite_code}</strong> at /desk → join. Watch this page update live.
          </Sticker>
        </div>
      )}
    </div>
  );
}
