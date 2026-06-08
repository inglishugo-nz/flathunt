import { cn } from "@/lib/utils";

type Props = {
  variant?: "amber" | "coral" | "sky" | "mint";
  rotate?: number;
  className?: string;
  children: React.ReactNode;
};

export function Sticker({ variant = "amber", rotate = -1.5, className, children }: Props) {
  const palette: Record<NonNullable<Props["variant"]>, string> = {
    amber: "sticky-note",
    coral: "sticky-note sticky-note--coral",
    sky: "sticky-note sticky-note--sky",
    mint: "sticky-note sticky-note--mint",
  };
  return (
    <div
      className={cn(palette[variant], "p-3 font-mono text-[13px] leading-tight", className)}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {children}
    </div>
  );
}
