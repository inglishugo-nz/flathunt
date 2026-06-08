import Link from "next/link";
import { Window } from "@/components/chrome/Window";
import { Sticker } from "@/components/chrome/Sticker";
import { Mascot } from "@/components/chrome/Mascot";
import { AsciiTitle } from "@/components/chrome/AsciiTitle";

export default function AboutPage() {
  return (
    <div className="crt relative min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <AsciiTitle />
        <Window icon="ℹ" title="About.txt">
          <div className="font-sans text-[15px] text-ink space-y-3 leading-relaxed">
            <p>
              FlatWhiteHunt started as a single 1300-line <code className="font-mono">index.html</code>{" "}
              file. One guy. One Netlify subdomain. 55 hand-curated listings. A retro Win-3.1 vibe.
              {" "}
              <Link href="/legacy/index.html" className="text-coral underline">You can still see it</Link>.
            </p>
            <p>
              This is v2. It exists because two flat hunters in north London couldn&rsquo;t agree on a
              postcode, and the existing rental search experience treats &ldquo;couple&rdquo; as 1 + 1 user, not
              one decision.
            </p>
            <p>
              The principle: <strong>one swipe deck per couple, one set of pins per couple, real
              listings pulled from real platforms, real-time notification when both partners say yes.</strong>
            </p>
            <p>
              We don&rsquo;t store payment info. We don&rsquo;t talk to estate agents on your behalf. We
              don&rsquo;t send marketing emails. We don&rsquo;t lock features behind &ldquo;Pro.&rdquo; If we
              ever do, we&rsquo;ll ship it on the home page in a satirical orange banner.
            </p>
            <p className="font-mono text-[13px] text-ink/70">
              Tech: Next.js 16 · Supabase (auth · DB · Realtime) · Mapbox · TravelTime API · Apify (scrapers) ·
              Vercel. Planned, not yet wired: PostHog (analytics + Session Replay) and Sentry.
            </p>
          </div>
        </Window>
        <div className="flex items-end justify-between gap-4">
          <Sticker variant="amber" rotate={-2} className="max-w-[60%]">
            Open source. Read the code at <Link href="https://github.com/inglishugo-nz/flathunt" className="underline">github</Link>. Send PRs. Or don&rsquo;t.
          </Sticker>
          <Mascot mood="judging" size={88} />
        </div>
        <div className="text-center font-mono text-[11px] text-cream/50">
          <Link href="/" className="underline hover:text-warm-amber">← back to README</Link>
        </div>
      </div>
    </div>
  );
}
