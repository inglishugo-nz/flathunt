import { cn } from "@/lib/utils";

/**
 * Preset avatars. No file uploads, no storage buckets, no cropping UI.
 * profiles.avatar_url stores "preset:<slug>" and this component renders
 * the matching glyph on a chrome-bevel tile. Flat-hunt themed, obviously.
 */
export type AvatarPreset = {
  slug: string;
  name: string;
  glyph: string;
  bg: string;
  fg: string;
};

export const AVATAR_PRESETS: AvatarPreset[] = [
  { slug: "pigeon", name: "the pigeon", glyph: "🐦", bg: "bg-warm-amber", fg: "text-deep-indigo" },
  { slug: "deposit", name: "the deposit", glyph: "💷", bg: "bg-mint", fg: "text-deep-indigo" },
  { slug: "damp-patch", name: "the damp patch", glyph: "💧", bg: "bg-sky", fg: "text-deep-indigo" },
  { slug: "boiler", name: "boiler", glyph: "🔥", bg: "bg-coral", fg: "text-cream" },
  { slug: "keys", name: "keys", glyph: "🔑", bg: "bg-cream", fg: "text-ink" },
  { slug: "box-fort", name: "box fort", glyph: "📦", bg: "bg-window-grey", fg: "text-ink" },
  { slug: "estate-agent", name: "estate agent", glyph: "🕴️", bg: "bg-deep-indigo-2", fg: "text-cream" },
  { slug: "zone-6", name: "zone 6", glyph: "🚆", bg: "bg-warm-grey", fg: "text-ink" },
];

export function presetFromAvatarUrl(avatarUrl: string | null | undefined): AvatarPreset | null {
  if (!avatarUrl?.startsWith("preset:")) return null;
  const slug = avatarUrl.slice("preset:".length);
  return AVATAR_PRESETS.find((p) => p.slug === slug) ?? null;
}

export function Avatar({
  avatarUrl,
  size = 28,
  className,
  title,
}: {
  avatarUrl: string | null | undefined;
  size?: number;
  className?: string;
  title?: string;
}) {
  const preset = presetFromAvatarUrl(avatarUrl);
  return (
    <span
      className={cn(
        "chrome-bevel inline-flex shrink-0 select-none items-center justify-center",
        preset ? cn(preset.bg, preset.fg) : "bg-window-grey text-ink/50",
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.55), lineHeight: 1 }}
      title={title ?? preset?.name}
      aria-label={preset ? `avatar: ${preset.name}` : "no avatar"}
      role="img"
    >
      {preset ? preset.glyph : "?"}
    </span>
  );
}
