import { Window } from "@/components/chrome/Window";
import { Sticker } from "@/components/chrome/Sticker";
import { Avatar } from "@/components/profile/Avatar";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { LeaveCoupleButton } from "@/components/profile/LeaveCoupleButton";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";

export default async function ProfilePage() {
  const user = (await getCurrentUser())!;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url, email")
    .eq("id", user.id)
    .maybeSingle();

  const membership = await getActiveCouple(user.id);
  const couple = membership?.couple ?? null;

  type PartnerProfile = {
    display_name: string | null;
    email: string | null;
    avatar_url: string | null;
  };
  let partner: PartnerProfile | null = null;
  if (membership) {
    const { data: members } = await supabase
      .from("couple_members")
      .select("user_id, profile:profiles(display_name, email, avatar_url)")
      .eq("couple_id", membership.couple_id);
    const row = members?.find((m) => m.user_id !== user.id);
    const p = row
      ? Array.isArray(row.profile)
        ? (row.profile[0] ?? null)
        : (row.profile ?? null)
      : null;
    partner = p as PartnerProfile | null;
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="font-mono text-[12px] text-warm-amber/80">/desk/profile/</div>
        <h1 className="font-display text-[28px] font-bold text-cream leading-tight mt-1">
          This is you.
        </h1>
        <p className="font-mono text-[12px] text-cream/60 mt-1">
          Name and avatar show up on your notes and comments. Choose wisely.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Window icon="👤" title="Profile.ctl" variant="amber" status={`signed in as ${profile?.email ?? user.email ?? "?"}`}>
          <ProfileForm
            initialDisplayName={profile?.display_name ?? ""}
            initialAvatarUrl={profile?.avatar_url ?? null}
          />
        </Window>

        <div className="space-y-4">
          <Window icon="❤" title="YourCouple.sys" variant="coral" status={couple ? (couple.status === "paired" ? "paired ✓" : "waiting for partner") : "not in a couple"}>
            {couple ? (
              <div className="space-y-3">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-ink/60">couple</div>
                  <div className="font-display text-[18px] font-bold text-ink">
                    {couple.name ?? "unnamed couple"}
                  </div>
                </div>
                {partner ? (
                  <div className="flex items-center gap-2">
                    <Avatar avatarUrl={partner.avatar_url} size={32} />
                    <div>
                      <div className="font-sans text-[14px] text-ink">
                        {partner.display_name ?? partner.email ?? "your partner"}
                      </div>
                      <div className="font-mono text-[11px] text-ink/60">your partner</div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-wider text-ink/60">
                      invite code
                    </div>
                    <div className="font-display text-[22px] font-bold text-ink tracking-widest">
                      {couple.invite_code}
                    </div>
                    <p className="font-mono text-[11px] text-ink/60 mt-1">
                      send this to your other half. they join at /desk.
                    </p>
                  </div>
                )}
                <div className="border-t-2 border-ink/10 pt-3">
                  <LeaveCoupleButton />
                </div>
              </div>
            ) : (
              <p className="font-sans text-[14px] text-ink">
                You&rsquo;re not in a couple yet. Head to the desktop to create or join one.
              </p>
            )}
          </Window>

          <Sticker variant="sky" rotate={1.5}>
            Your avatar is how your partner spots your hot takes in a thread.
            &ldquo;the damp patch&rdquo; is available. Just saying.
          </Sticker>
        </div>
      </div>
    </div>
  );
}
