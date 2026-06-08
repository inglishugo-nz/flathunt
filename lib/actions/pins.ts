"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";

const PinInsertSchema = z.object({
  label: z.string().trim().min(1).max(80),
  address: z.string().trim().max(240).nullable().optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  mode: z.enum(["transit", "walk", "cycle", "driving"]).default("transit"),
  maxMinutes: z.number().int().min(5).max(120).default(30),
  color: z.string().regex(/^#[0-9A-F]{6}$/i).default("#FFB347"),
  shared: z.boolean().default(false),
});

const PinUpdateSchema = PinInsertSchema.partial().extend({ id: z.string().uuid() });

export async function addPin(input: z.infer<typeof PinInsertSchema>) {
  const parsed = PinInsertSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid pin." };

  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "Not signed in." };
  const membership = await getActiveCouple(user.id);
  if (!membership) return { ok: false as const, error: "No active couple." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pins")
    .insert({
      couple_id: membership.couple_id,
      owner_user_id: parsed.data.shared ? null : user.id,
      label: parsed.data.label,
      address: parsed.data.address ?? null,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      mode: parsed.data.mode,
      max_minutes: parsed.data.maxMinutes,
      color: parsed.data.color,
    })
    .select("id")
    .single();
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/desk");
  revalidatePath("/desk/setup/pins");
  return { ok: true as const, id: data.id };
}

export async function updatePin(input: z.infer<typeof PinUpdateSchema>) {
  const parsed = PinUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid pin." };

  const supabase = await createClient();
  const { id, shared, ...rest } = parsed.data;
  const patch: Record<string, unknown> = {};
  if (rest.label !== undefined) patch.label = rest.label;
  if (rest.address !== undefined) patch.address = rest.address;
  if (rest.lat !== undefined) patch.lat = rest.lat;
  if (rest.lng !== undefined) patch.lng = rest.lng;
  if (rest.mode !== undefined) patch.mode = rest.mode;
  if (rest.maxMinutes !== undefined) patch.max_minutes = rest.maxMinutes;
  if (rest.color !== undefined) patch.color = rest.color;
  if (shared !== undefined) {
    const user = await getCurrentUser();
    patch.owner_user_id = shared ? null : user?.id ?? null;
  }
  const { error } = await supabase.from("pins").update(patch).eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  revalidatePath("/desk/setup/pins");
  return { ok: true as const };
}

export async function deletePin(id: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("pins")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  revalidatePath("/desk/setup/pins");
  return { ok: true as const };
}
