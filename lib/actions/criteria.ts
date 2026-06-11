"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";

const CriteriaSchema = z
  .object({
    minBedrooms: z.number().int().min(0).max(10).optional(),
    maxBedrooms: z.number().int().min(0).max(10).nullable().optional(),
    minRentPcm: z.number().int().min(0).max(20000).nullable().optional(),
    maxRentPcm: z.number().int().min(100).max(20000).optional(),
    propertyTypes: z.array(z.enum(["flat", "house", "studio", "maisonette"])).min(1).optional(),
    dealbreakers: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  })
  .refine(
    (v) => v.minBedrooms === undefined || v.maxBedrooms == null || v.minBedrooms <= v.maxBedrooms,
    { message: "Min bedrooms can't exceed max." },
  )
  .refine(
    (v) => v.minRentPcm == null || v.maxRentPcm === undefined || v.minRentPcm <= v.maxRentPcm,
    { message: "Min rent can't exceed max." },
  );

export async function updateCriteria(input: z.infer<typeof CriteriaSchema>) {
  const parsed = CriteriaSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid criteria." };

  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "Not signed in." };
  const membership = await getActiveCouple(user.id);
  if (!membership) return { ok: false as const, error: "No active couple." };

  const supabase = await createClient();
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.minBedrooms !== undefined) patch.min_bedrooms = parsed.data.minBedrooms;
  if (parsed.data.maxBedrooms !== undefined) patch.max_bedrooms = parsed.data.maxBedrooms;
  if (parsed.data.minRentPcm !== undefined) patch.min_rent_pcm = parsed.data.minRentPcm;
  if (parsed.data.maxRentPcm !== undefined) patch.max_rent_pcm = parsed.data.maxRentPcm;
  if (parsed.data.propertyTypes !== undefined) patch.property_types = parsed.data.propertyTypes;

  if (parsed.data.dealbreakers !== undefined) {
    // extras is a jsonb grab-bag; merge rather than clobber whatever else lives there.
    const { data: current } = await supabase
      .from("criteria")
      .select("extras")
      .eq("couple_id", membership.couple_id)
      .maybeSingle();
    const extras = (current?.extras as Record<string, unknown> | null) ?? {};
    patch.extras = { ...extras, dealbreakers: parsed.data.dealbreakers };
  }

  const { error } = await supabase
    .from("criteria")
    .update(patch)
    .eq("couple_id", membership.couple_id);
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/desk");
  revalidatePath("/welcome");
  return { ok: true as const };
}

export async function completeOnboarding() {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "Not signed in." };
  const membership = await getActiveCouple(user.id);
  if (!membership) return { ok: false as const, error: "No active couple." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("criteria")
    .update({ onboarded_at: new Date().toISOString() })
    .eq("couple_id", membership.couple_id);
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/desk");
  return { ok: true as const };
}
