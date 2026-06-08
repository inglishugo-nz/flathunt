import { cn } from "@/lib/utils";

type Stat = { label: string; value: string; tone?: "default" | "good" | "bad" };

const tones: Record<NonNullable<Stat["tone"]>, string> = {
  default: "text-warm-amber",
  good: "text-mint",
  bad: "text-coral",
};

export function StatBar({ items, className }: { items: Stat[]; className?: string }) {
  return (
    <div
      className={cn(
        "chrome-bevel-inset border-2 bg-deep-indigo-2 px-3 py-2 font-mono text-[12px] text-cream",
        "flex flex-wrap items-center gap-x-6 gap-y-1",
        className,
      )}
    >
      {items.map((s) => (
        <div key={s.label} className="flex items-center gap-1.5">
          <span className="opacity-60">{s.label}</span>
          <span className={cn("font-bold", tones[s.tone ?? "default"])}>{s.value}</span>
        </div>
      ))}
    </div>
  );
}
