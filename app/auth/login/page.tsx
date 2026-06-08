import { redirect } from "next/navigation";
import Link from "next/link";
import { Window } from "@/components/chrome/Window";
import { Sticker } from "@/components/chrome/Sticker";
import { Mascot } from "@/components/chrome/Mascot";
import { MagicLinkForm } from "@/components/auth/MagicLinkForm";
import { getCurrentUser } from "@/lib/supabase/server";

type SearchParams = Promise<{ code?: string; sent?: string }>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  const params = await searchParams;
  if (user) redirect(params.code ? `/auth/join/${params.code}` : "/desk");

  return (
    <div className="crt relative min-h-screen p-4 md:p-8 flex items-center justify-center">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center">
          <div className="font-mono text-[12px] text-warm-amber/80">
            flatwhitehunt.exe --auth=magic-link
          </div>
        </div>

        <Window icon="🔑" title="LOGIN.exe" status="No password to forget. Magic link to your inbox.">
          {params.sent ? (
            <div className="space-y-4 font-mono text-[14px]">
              <div className="border-2 border-mint bg-mint/20 p-3 text-ink">
                <p className="font-bold">→ Link sent.</p>
                <p className="mt-1">Check your inbox. Click the link. You&rsquo;re in.</p>
              </div>
              <p className="text-[12px] text-ink/60">
                Got nothing in 60 seconds? Check spam, then{" "}
                <Link className="text-coral underline" href="/auth/login">try again</Link>.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="font-sans text-[14px] text-ink leading-snug">
                Pop your email below. We&rsquo;ll send a one-time magic link. Click it and you&rsquo;re in.
                {params.code && (
                  <>
                    {" "}
                    <strong>You&rsquo;ll join couple <code className="bg-warm-amber/40 px-1 font-mono">{params.code}</code> after sign-in.</strong>
                  </>
                )}
              </p>
              <MagicLinkForm joinCode={params.code} />
              <p className="font-mono text-[11px] text-ink/50">
                We don&rsquo;t store passwords because we don&rsquo;t want to be hacked. We don&rsquo;t spam because spam is rude.
              </p>
            </div>
          )}
        </Window>

        <div className="flex items-end justify-between gap-3">
          <Sticker variant="amber" rotate={-2} className="max-w-[60%]">
            New here? Logging in <em>is</em> signing up. We figure it out.
          </Sticker>
          <Mascot mood="neutral" size={88} />
        </div>

        <div className="text-center font-mono text-[11px] text-cream/50 pt-4">
          <Link href="/" className="underline hover:text-warm-amber">← back to README</Link>
        </div>
      </div>
    </div>
  );
}
