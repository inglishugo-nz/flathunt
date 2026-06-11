import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";
import { SetupWizard } from "@/components/onboarding/SetupWizard";

/**
 * SETUP.EXE: the first-run wizard. New users land here from /desk until
 * their couple's criteria row has onboarded_at set. Also reachable any time
 * via the "redo SETUP.EXE" link on the desk (it just re-runs with prefills).
 */
export default async function WelcomePage() {
  const user = (await getCurrentUser())!;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  const membership = await getActiveCouple(user.id);

  let criteria: {
    min_bedrooms: number;
    max_bedrooms: number | null;
    min_rent_pcm: number | null;
    max_rent_pcm: number;
    property_types: string[];
    extras: Record<string, unknown>;
    onboarded_at: string | null;
  } | null = null;

  let pins: {
    id: string;
    label: string;
    address: string | null;
    lat: number;
    lng: number;
    mode: "transit" | "walk" | "cycle" | "driving";
    max_minutes: number;
    color: string;
    owner_user_id: string | null;
  }[] = [];

  if (membership) {
    const { data: crit } = await supabase
      .from("criteria")
      .select("min_bedrooms, max_bedrooms, min_rent_pcm, max_rent_pcm, property_types, extras, onboarded_at")
      .eq("couple_id", membership.couple_id)
      .maybeSingle();
    criteria = crit ?? null;

    const { data: pinRows } = await supabase
      .from("pins")
      .select("id, label, address, lat, lng, mode, max_minutes, color, owner_user_id")
      .eq("couple_id", membership.couple_id)
      .is("deleted_at", null)
      .order("created_at", { ascending: true });
    pins = (pinRows as typeof pins) ?? [];
  }

  return (
    <SetupWizard
      userId={user.id}
      email={user.email ?? ""}
      displayName={profile?.display_name ?? null}
      couple={
        membership
          ? {
              id: membership.couple.id,
              name: membership.couple.name,
              invite_code: membership.couple.invite_code,
              status: membership.couple.status,
            }
          : null
      }
      criteria={criteria}
      pins={pins}
      mapboxToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ""}
    />
  );
}
