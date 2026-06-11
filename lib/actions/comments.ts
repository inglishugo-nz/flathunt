"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getActiveCouple, getCurrentUser } from "@/lib/supabase/server";

const CommentSchema = z.object({
  listingId: z.string().uuid(),
  body: z.string().trim().min(1).max(2000),
});

/**
 * Posting a comment is a deliberate share: the comment is visible to both
 * partners. It never reveals swipes, only what you chose to say.
 */
export async function addListingComment(input: z.infer<typeof CommentSchema>) {
  const parsed = CommentSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid comment." };

  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "Not signed in." };

  const membership = await getActiveCouple(user.id);
  if (!membership) return { ok: false as const, error: "No couple." };

  const supabase = await createClient();
  const { error } = await supabase.from("listing_comments").insert({
    couple_id: membership.couple_id,
    listing_id: parsed.data.listingId,
    user_id: user.id,
    body: parsed.data.body,
  });
  if (error) return { ok: false as const, error: error.message };

  revalidatePath(`/desk/shortlist/${parsed.data.listingId}`);
  revalidatePath("/desk/shortlist");
  return { ok: true as const };
}
