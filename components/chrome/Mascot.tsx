import { cn } from "@/lib/utils";

/**
 * Pidgey — the FlatWhiteHunt pigeon. SVG so it scales, recolors, and
 * shows up in error pages, empty states, and the match modal. Carrying a
 * "FOR LET" sign because of course she is. Hand-drawn intentionally.
 */
type Props = {
  className?: string;
  mood?: "neutral" | "match" | "tired" | "judging";
  size?: number;
};

export function Mascot({ className, mood = "neutral", size = 120 }: Props) {
  const eye = mood === "tired" ? "—" : mood === "match" ? "★" : mood === "judging" ? "•" : "●";
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={cn("select-none", className)}
      role="img"
      aria-label={`Pidgey looking ${mood}`}
    >
      <ellipse cx="60" cy="78" rx="32" ry="26" fill="#7B8AA1" />
      <circle cx="60" cy="48" r="22" fill="#90A0B7" />
      <path d="M82 50 L98 48 L82 56 Z" fill="#FFB347" />
      <circle cx="54" cy="44" r="5" fill="#FFF8E7" />
      <circle cx="68" cy="44" r="5" fill="#FFF8E7" />
      <text x="54" y="48" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#1A1A1A">
        {eye}
      </text>
      <text x="68" y="48" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#1A1A1A">
        {eye}
      </text>
      <path d="M40 92 L36 102 M60 96 L60 106 M80 92 L84 102" stroke="#FFB347" strokeWidth="2" />
      <g transform="translate(72 72) rotate(8)">
        <rect x="-2" y="-2" width="38" height="22" fill="#FFF8E7" stroke="#1A1A1A" strokeWidth="1.5" />
        <text x="17" y="13" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#1A1A1A" fontWeight="700">
          FOR LET
        </text>
        <line x1="-2" y1="-2" x2="-6" y2="-10" stroke="#7B8AA1" strokeWidth="1.5" />
      </g>
    </svg>
  );
}
