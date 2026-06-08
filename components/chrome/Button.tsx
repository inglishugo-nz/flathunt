"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "amber" | "coral" | "ghost";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  default: "bg-window-grey text-ink hover:bg-warm-grey",
  amber: "bg-warm-amber text-deep-indigo hover:bg-warm-amber-2",
  coral: "bg-coral text-cream hover:bg-[#E55353]",
  ghost: "bg-transparent text-cream hover:bg-cream/10",
};

const sizes: Record<Size, string> = {
  sm: "px-3 py-1 text-[12px]",
  md: "px-4 py-2 text-[14px]",
  lg: "px-6 py-3 text-[15px]",
};

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "default", size = "md", className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        "chrome-bevel font-mono font-bold uppercase tracking-wide select-none",
        "active:translate-x-[1px] active:translate-y-[1px] active:[border-top-color:var(--border-dark)] active:[border-left-color:var(--border-dark)] active:[border-right-color:var(--border-light)] active:[border-bottom-color:var(--border-light)]",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        "transition-colors",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
