"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { newInviteCode, normaliseInviteCode } from "@/lib/invite-code";

const CreateCoupleSchema = z.object({
  name: z.string().trim().min(1).max(120).optional().nullable(),
});

export async function createCouple(formData: FormData): Promise<{ ok: true; coupleId: string } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "Not signed in." };

  const parsed = CreateCoupleSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { ok: false, error: "Invalid input." };

  // Are they already in a couple?
  const { data: existing } = await supabase
    .from("couple_members")
    .select("couple_id")
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (existing) return { ok: true, coupleId: existing.couple_id };

  // Try a few invite codes in case of collision (extremely rare with 32^6 space).
  let inviteCode = newInviteCode();
  let coupleId: string | null = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: couple, error: cerr } = await supabase
      .from("couples")
      .insert({
        name: parsed.data.name ?? null,
        invite_code: inviteCode,
        created_by: auth.user.id,
        status: "open",
      })
      .select("id")
      .single();
    if (!cerr && couple) {
      coupleId = couple.id;
      break;
    }
    if (cerr && cerr.code === "23505") {
      inviteCode = newInviteCode();
      continue;
    }
    return { ok: false, error: cerr?.message ?? "Couldn't create couple." };
  }
  if (!coupleId) return { ok: false, error: "Couldn't reserve an invite code. Try again." };

  const { error: merr } = await supabase.from("couple_members").insert({
    couple_id: coupleId,
    user_id: auth.user.id,
    role: "initiator",
  });
  if (merr) return { ok: false, error: merr.message };

  await supabase
    .from("criteria")
    .insert({ couple_id: coupleId, max_rent_pcm: 3000 })
    .select();

  revalidatePath("/desk");
  return { ok: true, coupleId };
}

export async function joinCouple(rawCode: string): Promise<{ ok: true; coupleId: string } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "Not signed in." };

  const code = normaliseInviteCode(rawCode);
  const { data: couple, error: cerr } = await supabase
    .from("couples")
    .select("id, status, created_by")
    .eq("invite_code", code)
    .maybeSingle();
  if (cerr || !couple) return { ok: false, error: "Invite code not found." };
  if (couple.status === "archived") return { ok: false, error: "That couple is archived." };
  if (couple.created_by === auth.user.id) {
    revalidatePath("/desk");
    return { ok: true, coupleId: couple.id };
  }

  // Already a member?
  const { data: existing } = await supabase
    .from("couple_members")
    .select("couple_id")
    .eq("couple_id", couple.id)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (existing) {
    revalidatePath("/desk");
    return { ok: true, coupleId: couple.id };
  }

  const { error: ierr } = await supabase.from("couple_members").insert({
    couple_id: couple.id,
    user_id: auth.user.id,
    role: "partner",
  });
  if (ierr) return { ok: false, error: ierr.message };

  await supabase
    .from("couples")
    .update({ status: "paired", paired_at: new Date().toISOString() })
    .eq("id", couple.id);

  revalidatePath("/desk");
  return { ok: true, coupleId: couple.id };
}

export async function leaveCouple(): Promise<void> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  await supabase.from("couple_members").delete().eq("user_id", auth.user.id);
  revalidatePath("/desk");
  redirect("/desk");
}
