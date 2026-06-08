import { redirect } from "next/navigation";
import Link from "next/link";
import { Window } from "@/components/chrome/Window";
import { Mascot } from "@/components/chrome/Mascot";
import { JoinFromInvite } from "@/components/setup/JoinFromInvite";
import { getCurrentUser } from "@/lib/supabase/server";

export default async function InviteJoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?code=${encodeURIComponent(code)}`);

  return (
    <div className="crt relative min-h-screen p-4 md:p-8 flex items-center justify-center">
      <div className="w-full max-w-lg space-y-4">
        <Window icon="🤝" title={`JoinCouple.app — code ${code}`} variant="amber">
          <div className="flex items-start gap-4">
            <Mascot size={88} mood="match" />
            <div className="flex-1 space-y-3 font-sans text-[14px] text-ink leading-snug">
              <p>
                <strong>You&rsquo;re about to join couple <span className="font-mono">{code}</span>.</strong>
              </p>
              <p className="text-ink/70">
                Hit confirm and we&rsquo;ll pair your accounts. From that moment, you&rsquo;ll share a swipe
                deck, a map of pins, and any matches you both swipe right on.
              </p>
              <JoinFromInvite code={code} />
            </div>
          </div>
        </Window>
        <div className="text-center">
          <Link href="/desk" className="font-mono text-[11px] text-cream/50 underline hover:text-warm-amber">
            ← back to desktop
          </Link>
        </div>
      </div>
    </div>
  );
}
