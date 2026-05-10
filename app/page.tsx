import Link from "next/link";
import { Window } from "@/components/chrome/Window";
import { Button } from "@/components/chrome/Button";
import { StatBar } from "@/components/chrome/StatBar";
import { Sticker } from "@/components/chrome/Sticker";
import { AsciiTitle } from "@/components/chrome/AsciiTitle";
import { Mascot } from "@/components/chrome/Mascot";
import { getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function MarketingHome() {
  const user = await getCurrentUser();
  if (user) redirect("/desk");

  return (
    <div className="crt relative min-h-screen overflow-x-hidden p-4 md:p-8">
      <header className="mx-auto max-w-6xl">
        <div className="font-mono text-[12px] text-warm-amber/80">
          flatwhitehunt.exe --mode=couples --city=london --budget=panicked
        </div>
        <AsciiTitle className="mt-3" />
        <StatBar
          className="mt-4"
          items={[
            { label: "VERSION:", value: "v2.0-alpha" },
            { label: "USERS:", value: "Hugo + Holly + maybe you" },
            { label: "PLATFORMS:", value: "Rightmove × Zoopla × OpenRent" },
            { label: "LISTING_DEDUP:", value: "ON", tone: "good" },
            { label: "STATUS:", value: "ACTIVELY DESPERATE", tone: "bad" },
          ]}
        />
      </header>

      <main className="mx-auto mt-10 grid max-w-6xl gap-8 md:grid-cols-[1.4fr_1fr]">
        <Window
          icon="📁"
          title="README.txt — What is this?"
          status="C:\WHATISTHIS> Tinder for couples to find a London flat."
        >
          <div className="space-y-4 font-sans text-[15px] leading-relaxed">
            <p className="text-[20px] font-display font-bold leading-tight md:text-[26px]">
              You and your partner can&rsquo;t agree on a flat? <span className="scribble">We did the maths.</span>
            </p>
            <p>
              Drop your office, your gym, your favourite pub on the map. We pull every live rental listing across
              Rightmove, Zoopla, and OpenRent. Filter by <em>your</em> commute, not someone else&rsquo;s
              postcode lookup. Then swipe.
            </p>
            <p>
              When <strong>both of you</strong> swipe right on the same flat, it&rsquo;s a match. You both get a
              ping. You stop arguing about Wapping versus Walthamstow.
            </p>
            <ul className="font-mono text-[13px] text-ink/70 space-y-1 mt-4">
              <li>→ Real listings. No fake stock photos.</li>
              <li>→ Transit-aware travel time, not driving distance (this is London).</li>
              <li>→ One swipe deck per couple. Synced live across phones.</li>
              <li>→ No estate agent calls you. Promise.</li>
            </ul>
            <div className="flex flex-wrap items-center gap-3 pt-4">
              <Link href="/auth/login">
                <Button variant="amber" size="lg">▸ Sign up — free (it has to be, we&rsquo;re broke)</Button>
              </Link>
              <Link href="/legacy/index.html" prefetch={false}>
                <Button variant="default" size="lg">View v1 (the static one)</Button>
              </Link>
            </div>
            <p className="font-mono text-[11px] text-ink/50 pt-2">
              *Yes, we know the CTA is shameless. That&rsquo;s the point.
            </p>
          </div>
        </Window>

        <div className="space-y-4">
          <Window icon="🐦" title="Pidgey — your hunting companion" variant="amber">
            <div className="flex items-center gap-4">
              <Mascot size={96} />
              <div className="font-mono text-[13px] text-ink leading-snug">
                <p className="font-bold">Pidgey here.</p>
                <p className="mt-1">I&rsquo;ve been pecking around London listings since you started reading this paragraph. There are 4 new ones already.</p>
              </div>
            </div>
          </Window>

          <Sticker variant="coral" rotate={2}>
            Built by a guy whose tenancy ends in 6 weeks. The urgency is canon.
          </Sticker>

          <Sticker variant="sky" rotate={-3}>
            <span className="font-bold">Tech that&rsquo;s under the hood:</span>
            <br />
            Next.js 16 · Supabase · Mapbox · Apify · Inngest · TravelTime API · PostHog
          </Sticker>
        </div>
      </main>

      <section className="mx-auto mt-16 max-w-6xl">
        <Window icon="ℹ" title="HOW_IT_WORKS.dat" variant="sky">
          <div className="grid gap-4 md:grid-cols-4 font-sans">
            <Step n={1} title="Sign up + invite your partner" body="Magic link, no password to forget. Share a 6-letter code with your partner. They join. You&rsquo;re paired." />
            <Step n={2} title="Drop pins on a map" body="Your office. Their gym. The mate&rsquo;s flat you crash at. Set max travel-time per pin." />
            <Step n={3} title="Swipe through real flats" body="Listings pulled live from Rightmove + Zoopla + OpenRent. Deduplicated. Filtered by your pins." />
            <Step n={4} title="Match → discuss → book" body="Both swipe right? Match modal fires on both phones. Match Room opens for notes, photos, &lsquo;this kitchen is grim&rsquo;." />
          </div>
        </Window>
      </section>

      <section className="mx-auto mt-12 max-w-6xl">
        <Window icon="❓" title="WHO_THIS_IS_FOR.txt">
          <div className="grid gap-6 md:grid-cols-2 font-sans text-[14px]">
            <div>
              <h3 className="font-display font-bold text-[18px] mb-2">For:</h3>
              <ul className="space-y-1.5 text-ink">
                <li>→ Couples flat-hunting in London</li>
                <li>→ People who&rsquo;ve had &ldquo;just one more property tab&rdquo; said to them</li>
                <li>→ Anyone who has cried in a 35-min train delay</li>
              </ul>
            </div>
            <div>
              <h3 className="font-display font-bold text-[18px] mb-2">Warning: not for you if</h3>
              <ul className="space-y-1.5 text-ink/70">
                <li>→ You like &ldquo;jump on a quick call&rdquo; with sales</li>
                <li>→ You have £4M and Foxtons on speed-dial</li>
                <li>→ You don&rsquo;t live in London (we&rsquo;ll fix this)</li>
              </ul>
            </div>
          </div>
        </Window>
      </section>

      <footer className="mx-auto mt-16 max-w-6xl border-t-4 border-warm-amber/30 pt-6 font-mono text-[12px] text-cream/70">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            → Built by Hugo in a state of rental desperation (active deadline)<br />
            → Source on <Link href="https://github.com/inglishugo-nz/flathunt" className="text-warm-amber underline">GitHub</Link>
            {" · "}
            <Link href="/about" className="text-warm-amber underline">About</Link>
            {" · "}
            <Link href="/privacy" className="text-warm-amber underline">Legally-required privacy page</Link>
          </div>
          <div className="text-cream/50">
            Press ↑↑↓↓←→←→BA. We dare you.
          </div>
        </div>
      </footer>
    </div>
  );
}

function Step({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <div className="border-2 border-ink/20 bg-cream p-3 text-ink">
      <div className="font-mono text-[11px] text-ink/60">STEP_{n}</div>
      <div className="font-display font-bold text-[15px] mt-1">{title}</div>
      <div className="text-[13px] mt-1.5 leading-snug">{body}</div>
    </div>
  );
}
