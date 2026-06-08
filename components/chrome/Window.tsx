import { cn } from "@/lib/utils";

type Props = {
  title: string;
  icon?: string;
  className?: string;
  contentClassName?: string;
  status?: string;
  variant?: "default" | "amber" | "coral" | "sky";
  children: React.ReactNode;
};

const variantBar: Record<NonNullable<Props["variant"]>, string> = {
  default: "bg-gradient-to-r from-deep-indigo-2 to-[#4A3F7A] text-cream",
  amber: "bg-gradient-to-r from-warm-amber to-warm-amber-2 text-deep-indigo",
  coral: "bg-gradient-to-r from-coral to-[#C84A4A] text-cream",
  sky: "bg-gradient-to-r from-sky to-[#3DA3D6] text-deep-indigo",
};

export function Window({
  title,
  icon = "▣",
  className,
  contentClassName,
  status,
  variant = "default",
  children,
}: Props) {
  return (
    <div
      className={cn(
        "chrome-bevel bg-window-grey shadow-chrome relative",
        className,
      )}
    >
      <div
        className={cn(
          "flex items-center justify-between px-2 py-1 font-mono text-[13px] font-bold",
          variantBar[variant],
        )}
      >
        <div className="flex items-center gap-2">
          <span className="select-none">{icon}</span>
          <span className="truncate">{title}</span>
        </div>
        <div className="flex items-center gap-1 select-none">
          <ChromeBtn>_</ChromeBtn>
          <ChromeBtn>□</ChromeBtn>
          <ChromeBtn>×</ChromeBtn>
        </div>
      </div>
      <div className={cn("p-4 text-ink", contentClassName)}>{children}</div>
      {status && (
        <div className="chrome-bevel-inset border-2 m-1 mt-0 px-2 py-1 font-mono text-[11px] text-ink/80 bg-warm-grey">
          {status}
        </div>
      )}
    </div>
  );
}

function ChromeBtn({ children }: { children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "chrome-bevel inline-flex h-[18px] w-[18px] items-center justify-center bg-window-grey text-[12px] font-bold text-ink",
      )}
      style={{ borderWidth: 2 }}
    >
      {children}
    </span>
  );
}
