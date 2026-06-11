import Link from "next/link";
import { redirect } from "next/navigation";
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
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[24px] md:text-[30px] font-bold text-cream leading-tight">
              First time? Run the installer.
            </h1>
            <p className="font-mono text-[12px] text-cream/60 mt-1">
              90 seconds. budget, dealbreakers, pins, partner. done.
            </p>
          </div>
          <Link href="/welcome">
            <Button variant="amber" size="lg">▸ Run SETUP.EXE →</Button>
          </Link>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <CreateCouplePanel />
          <JoinCouplePanel />
        </div>
      </div>
    );
  }

  // New couples land in SETUP.EXE until they finish it. The migration
  // backfills onboarded_at for pre-wizard couples, so only genuinely
  // fresh couples get redirected.
  const { data: onboardingRow } = await supabase
    .from("criteria")
    .select("onboarded_at")
    .eq("couple_id", membership.couple_id)
    .maybeSingle();
  if (onboardingRow && !onboardingRow.onboarded_at) redirect("/welcome");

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

  const { count: commentCount } = await supabase
    .from("listing_comments")
    .select("id", { count: "exact", head: true })
    .eq("couple_id", couple.id);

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

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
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

        <Window icon="🗂" title="Shortlist.exe" variant="sky" status="The unsure pile">
          <div className="space-y-3">
            <div className="font-display text-[28px] font-bold text-ink leading-none">
              {commentCount ?? 0}
            </div>
            <p className="font-sans text-[13px] text-ink leading-snug">
              comments in play. Discuss any flat with your partner without revealing your swipes.
            </p>
            <Link href="/desk/shortlist">
              <Button variant="default">Open shortlist →</Button>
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

      <div className="pt-2">
        <Link
          href="/welcome"
          className="font-mono text-[11px] text-cream/40 transition-colors hover:text-warm-amber"
        >
          → redo SETUP.EXE (budget, dealbreakers, pins)
        </Link>
      </div>
    </div>
  );
}
