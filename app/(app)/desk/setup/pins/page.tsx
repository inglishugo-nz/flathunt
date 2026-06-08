import { Window } from "@/components/chrome/Window";
import { Sticker } from "@/components/chrome/Sticker";
import { PinMapClient } from "@/components/setup/PinMapClient";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";

export default async function PinsPage() {
  const user = (await getCurrentUser())!;
  const membership = await getActiveCouple(user.id);
  if (!membership) {
    return (
      <Window icon="📍" title="Pins.app">
        <p className="font-sans text-[14px] text-ink">
          Pair up first. Drop pins is a couple thing.
        </p>
      </Window>
    );
  }

  const supabase = await createClient();
  const { data: pins } = await supabase
    .from("pins")
    .select("id, label, address, lat, lng, mode, max_minutes, color, owner_user_id")
    .eq("couple_id", membership.couple_id)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[12px] text-warm-amber/80">/desk/setup/pins/</div>
          <h1 className="font-display text-[28px] font-bold text-cream leading-tight mt-1">
            Drop pins where life happens.
          </h1>
          <p className="font-mono text-[12px] text-cream/60 mt-1">
            Click the map. Add work, gym, mum&rsquo;s house. Set how long you&rsquo;re willing to spend.
          </p>
        </div>
        <Sticker variant="amber" rotate={-2} className="max-w-[260px]">
          Pro-tip: drop your gym pin <em>last</em>. You&rsquo;ll be honest about how often you go.
        </Sticker>
      </div>

      {!mapboxToken && (
        <Window icon="⚠" title="Map disabled — missing token" variant="coral">
          <p className="font-mono text-[13px] text-ink">
            Set <code className="bg-warm-amber/40 px-1">NEXT_PUBLIC_MAPBOX_TOKEN</code> in <code>.env.local</code> to enable the map.
            See <code>DEPLOY.md</code> for the 30-second sign-up.
          </p>
        </Window>
      )}

      <Window icon="🗺" title="Map.app — Greater London" contentClassName="p-0">
        <PinMapClient
          pins={pins ?? []}
          coupleId={membership.couple_id}
          userId={user.id}
          mapboxToken={mapboxToken}
        />
      </Window>
    </div>
  );
}
