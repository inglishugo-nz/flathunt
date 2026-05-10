"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/desk", label: "Desktop" },
  { href: "/desk/deck", label: "Swipe" },
  { href: "/desk/matches", label: "Matches" },
  { href: "/desk/setup/pins", label: "Pins" },
];

export function DeskNav({ email }: { email: string }) {
  const path = usePathname();
  return (
    <div className="flex items-center gap-1 md:gap-3">
      <nav className="hidden md:flex items-center gap-1">
        {items.map((it) => {
          const active = path === it.href || (it.href !== "/desk" && path.startsWith(it.href));
          return (
            <Link
              key={it.href}
              href={it.href}
              className={cn(
                "font-mono text-[12px] uppercase tracking-wider px-3 py-1.5 chrome-bevel",
                active ? "bg-warm-amber text-deep-indigo" : "bg-window-grey text-ink hover:bg-warm-grey",
              )}
            >
              {it.label}
            </Link>
          );
        })}
      </nav>
      <form action="/auth/signout" method="post">
        <button
          type="submit"
          className="font-mono text-[11px] uppercase tracking-wider px-2.5 py-1 chrome-bevel bg-window-grey text-ink hover:bg-coral hover:text-cream"
          title={email}
        >
          {email.split("@")[0].slice(0, 8)}↳
        </button>
      </form>
    </div>
  );
}
