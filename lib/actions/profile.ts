"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

const ProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
  // Preset avatars only: "preset:<slug>". No file uploads, no arbitrary URLs.
  avatarUrl: z
    .string()
    .regex(/^preset:[a-z0-9-]+$/)
    .nullable()
    .optional(),
});

export async function updateProfile(input: z.infer<typeof ProfileSchema>) {
  const parsed = ProfileSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Give us a name. Any name." };

  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "Not signed in." };

  const update: { display_name: string; avatar_url?: string | null } = {
    display_name: parsed.data.displayName,
  };
  if (parsed.data.avatarUrl !== undefined) update.avatar_url = parsed.data.avatarUrl;

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/desk");
  revalidatePath("/desk/profile");
  revalidatePath("/welcome");
  return { ok: true as const };
}
