import Link from "next/link";
import { Window } from "@/components/chrome/Window";

export default function PrivacyPage() {
  return (
    <div className="crt relative min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-3xl space-y-4">
        <Window icon="📜" title="LEGALLY-REQUIRED-PRIVACY-PAGE.txt">
          <div className="font-sans text-[14px] text-ink space-y-3 leading-relaxed">
            <p className="font-display text-[20px] font-bold">What we store</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>Your email address (so we can send you a magic link)</li>
              <li>Your couple invite code, your partner&rsquo;s email</li>
              <li>The lat/lng of pins you drop on a map</li>
              <li>Listings you swiped on, and how (left/right/super)</li>
              <li>Notes you write inside a match room</li>
            </ul>
            <p className="font-display text-[20px] font-bold pt-2">What we don&rsquo;t store</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>Passwords (we don&rsquo;t use them, magic link only)</li>
              <li>Payment info (we don&rsquo;t take payments)</li>
              <li>Your address book, contacts, calendar</li>
              <li>Anything else we don&rsquo;t need</li>
            </ul>
            <p className="font-display text-[20px] font-bold pt-2">Who sees your data</p>
            <p>
              Your partner sees the data inside your couple. That&rsquo;s the whole point. Nobody else.
              Listings are deduplicated globally but your swipes and matches are RLS-locked to your couple.
            </p>
            <p className="font-display text-[20px] font-bold pt-2">Analytics</p>
            <p>
              We use PostHog (product analytics and Session Replay) so we can see when the swipe gesture
              feels broken, but only when the person running this deployment has switched it on by setting
              an analytics key. No key, no tracking: not even the analytics script loads. When it is on,
              data goes to PostHog&rsquo;s EU infrastructure, form inputs are masked in replays, and we
              honour your browser&rsquo;s Do Not Track setting: turn DNT on and we don&rsquo;t track you,
              full stop. Questions?{" "}
              <a className="text-coral underline" href="mailto:hugo@flatwhitehunt.com">Email us</a>.
            </p>
            <p className="font-mono text-[12px] text-ink/60 pt-3">
              UK GDPR controller: Hugo Inglis. UK rep TBD. This page is hand-written, not lawyered. If something
              important to you is missing, email and we&rsquo;ll add it.
            </p>
          </div>
        </Window>
        <div className="text-center font-mono text-[11px] text-cream/50">
          <Link href="/" className="underline hover:text-warm-amber">← back to README</Link>
        </div>
      </div>
    </div>
  );
}
