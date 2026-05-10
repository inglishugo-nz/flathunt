import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

function getEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return { url, anon, configured: !!(url && anon) };
}

export function isSupabaseConfigured() {
  const env = getEnv();
  return env.configured;
}

export async function createClient() {
  const env = getEnv();
  if (!env.configured) {
    throw new Error("Supabase env not set — see DEPLOY.md");
  }
  const cookieStore = await cookies();
  return createServerClient(env.url!, env.anon!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(items: { name: string; value: string; options?: Record<string, unknown> }[]) {
        try {
          for (const { name, value, options } of items) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can't set cookies; middleware handles refresh.
        }
      },
    },
  });
}

export async function getCurrentUser() {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
}

export async function getActiveCouple(userId: string) {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("couple_members")
    .select("couple_id, role, couple:couples(*)")
    .eq("user_id", userId)
    .order("joined_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!membership) return null;
  return membership as unknown as {
    couple_id: string;
    role: "initiator" | "partner";
    couple: {
      id: string;
      name: string | null;
      invite_code: string;
      status: "open" | "paired" | "archived";
      created_by: string;
      created_at: string;
      paired_at: string | null;
    };
  };
}
