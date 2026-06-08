"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";

const NoteSchema = z.object({
  matchId: z.string().uuid(),
  body: z.string().trim().min(1).max(2000),
});

const StatusSchema = z.object({
  matchId: z.string().uuid(),
  status: z.enum(["new", "viewed", "shortlisted", "booked", "dead"]),
});

export async function addMatchNote(input: z.infer<typeof NoteSchema>) {
  const parsed = NoteSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid note." };
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "Not signed in." };
  const supabase = await createClient();
  const { error } = await supabase.from("match_notes").insert({
    match_id: parsed.data.matchId,
    user_id: user.id,
    body: parsed.data.body,
  });
  if (error) return { ok: false as const, error: error.message };
  revalidatePath(`/desk/matches/${parsed.data.matchId}`);
  return { ok: true as const };
}

export async function setMatchStatus(input: z.infer<typeof StatusSchema>) {
  const parsed = StatusSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid status." };
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "Not signed in." };
  const membership = await getActiveCouple(user.id);
  if (!membership) return { ok: false as const, error: "No couple." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("matches")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.matchId)
    .eq("couple_id", membership.couple_id);
  if (error) return { ok: false as const, error: error.message };
  revalidatePath(`/desk/matches/${parsed.data.matchId}`);
  revalidatePath("/desk/matches");
  return { ok: true as const };
}
