import { createClient as createSb } from "@supabase/supabase-js";

/**
 * Admin client — uses the service role key. Only ever instantiate from
 * server code (route handlers, server actions, cron). Never expose this
 * key to the browser bundle.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase admin env missing");
  return createSb(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
