"use server";

import { z } from "zod";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";
import {
  buildEnquiryEmail,
  buildFollowUp,
  type EnquiryEmail,
  type EnquiryListing,
  type EnquiryProfile,
} from "@/lib/concierge/enquiry";

const DraftSchema = z.object({
  matchId: z.string().uuid(),
});

export type DraftEnquiryResult =
  | {
      ok: true;
      enquiry: EnquiryEmail;
      followUp: EnquiryEmail;
      listingAddress: string;
    }
  | { ok: false; error: string };

export async function draftEnquiry(input: z.infer<typeof DraftSchema>): Promise<DraftEnquiryResult> {
  const parsed = DraftSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid match." };

  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const membership = await getActiveCouple(user.id);
  if (!membership) return { ok: false, error: "No couple." };

  const supabase = await createClient();

  // Couple-scoped fetch: a match outside your couple is a 404, not a leak.
  const { data: match, error: matchError } = await supabase
    .from("matches")
    .select(
      "id, couple_id, listing:listings(address, postcode, price_pcm, bedrooms, property_type, agent_name, sources:listing_sources(source, source_url))",
    )
    .eq("id", parsed.data.matchId)
    .eq("couple_id", membership.couple_id)
    .maybeSingle();
  if (matchError) return { ok: false, error: matchError.message };
  if (!match) return { ok: false, error: "Match not found." };

  const listing = match.listing as unknown as EnquiryListing | null;
  if (!listing) return { ok: false, error: "Listing not found." };

  const [{ data: members }, { data: criteria }] = await Promise.all([
    supabase
      .from("couple_members")
      .select("user_id, profile:profiles(display_name, email)")
      .eq("couple_id", membership.couple_id)
      .order("joined_at", { ascending: true }),
    supabase
      .from("criteria")
      .select("min_bedrooms, max_rent_pcm")
      .eq("couple_id", membership.couple_id)
      .maybeSingle(),
  ]);

  // Put the signed-in user first so the email signs off in their voice.
  const profiles = (members ?? [])
    .sort((a, b) => (a.user_id === user.id ? -1 : b.user_id === user.id ? 1 : 0))
    .map((m: Record<string, unknown>) =>
      Array.isArray(m.profile) ? (m.profile[0] ?? null) : (m.profile ?? null),
    )
    .filter(Boolean) as EnquiryProfile[];

  const couple = { name: membership.couple.name };
  const enquiry = buildEnquiryEmail(listing, couple, profiles, criteria ?? null);
  const followUp = buildFollowUp(listing, couple, profiles);

  return {
    ok: true,
    enquiry,
    followUp,
    listingAddress: listing.address ?? listing.postcode ?? "the property",
  };
}
