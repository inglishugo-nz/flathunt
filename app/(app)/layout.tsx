import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { Mascot } from "@/components/chrome/Mascot";
import { DeskNav } from "@/components/chrome/DeskNav";

// Every route under (app) is authed and per-session, so it can never be
// statically prerendered. Force the whole segment dynamic, otherwise the
// production build crashes trying to prerender these pages without a user.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <div className="crt relative min-h-screen">
      <header className="border-b-4 border-warm-amber/30 bg-deep-indigo-2 px-4 py-2.5 md:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <Link href="/desk" className="flex items-center gap-3 group">
            <Mascot size={36} />
            <span className="font-mono font-bold text-warm-amber text-[14px] group-hover:text-cream transition-colors">
              flatwhitehunt.exe
            </span>
          </Link>
          <DeskNav
            email={user.email ?? ""}
            displayName={profile?.display_name ?? null}
            avatarUrl={profile?.avatar_url ?? null}
          />
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4 md:p-8">{children}</main>
    </div>
  );
}
