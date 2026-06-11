"use client";

type Props = {
  email: string;
  name: string;
  onName: (v: string) => void;
  hasCouple: boolean;
  joinCode: string;
  onJoinCode: (v: string) => void;
};

export function StepWelcome({ email, name, onName, hasCouple, joinCode, onJoinCode }: Props) {
  return (
    <div className="space-y-4">
      <p className="font-sans text-[15px] text-ink leading-relaxed">
        <span className="font-display font-bold text-[18px]">Welcome to FlatWhiteHunt.</span>
        <br />
        This wizard sets up your budget, your dealbreakers, and the places your
        life actually happens. Then you swipe, your partner swipes, and when you
        both say yes to the same flat it&rsquo;s a match.
      </p>

      <ul className="font-mono text-[12px] text-ink/70 space-y-1">
        <li>→ budget + bedrooms</li>
        <li>→ property type + dealbreakers</li>
        <li>→ pins on a map (work, gym, your mate&rsquo;s sofa)</li>
        <li>→ invite your partner</li>
      </ul>

      <label className="block">
        <span className="font-mono text-[11px] uppercase tracking-wider text-ink/70">
          your_name.txt (what your partner sees)
        </span>
        <input
          type="text"
          value={name}
          onChange={(e) => onName(e.target.value)}
          placeholder={email.split("@")[0] || "e.g. Hugo"}
          autoFocus
          maxLength={60}
          className="chrome-bevel-inset mt-1 w-full border-2 bg-cream px-3 py-2 font-mono text-[14px] text-ink placeholder:text-ink/30 focus:outline-none focus:bg-white"
        />
      </label>

      {!hasCouple && (
        <details className="group">
          <summary className="cursor-pointer select-none font-mono text-[12px] text-ink/60 hover:text-ink">
            ▸ got an invite code from your partner? join their couple instead
          </summary>
          <label className="mt-2 block">
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink/70">
              invite_code (6 letters, leave blank to start fresh)
            </span>
            <input
              type="text"
              value={joinCode}
              onChange={(e) => onJoinCode(e.target.value.toUpperCase())}
              placeholder="e.g. KETTLE"
              maxLength={8}
              className="chrome-bevel-inset mt-1 w-full border-2 bg-cream px-3 py-2 font-mono text-[14px] tracking-widest text-ink placeholder:text-ink/30 focus:outline-none focus:bg-white"
            />
          </label>
        </details>
      )}

      <p className="font-mono text-[11px] text-ink/50">
        takes about 90 seconds. less time than reading one listing description
        that says &ldquo;cosy&rdquo; and means &ldquo;cupboard&rdquo;.
      </p>
    </div>
  );
}
