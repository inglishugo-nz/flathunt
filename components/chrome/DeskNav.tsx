"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "@/components/profile/Avatar";
import { cn } from "@/lib/utils";

const items = [
  { href: "/desk", label: "Desktop" },
  { href: "/desk/deck", label: "Swipe" },
  { href: "/desk/matches", label: "Matches" },
  { href: "/desk/shortlist", label: "Shortlist" },
  { href: "/desk/setup/pins", label: "Pins" },
];

export function DeskNav({
  email,
  displayName,
  avatarUrl,
}: {
  email: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}) {
  const path = usePathname();
  const name = displayName ?? email.split("@")[0];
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
      <Link
        href="/desk/profile"
        title={email}
        className={cn(
          "flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider px-2 py-1 chrome-bevel",
          path.startsWith("/desk/profile")
            ? "bg-warm-amber text-deep-indigo"
            : "bg-window-grey text-ink hover:bg-warm-grey",
        )}
      >
        <Avatar avatarUrl={avatarUrl} size={20} />
        <span className="max-w-[88px] truncate">{name}</span>
      </Link>
      <form action="/auth/signout" method="post">
        <button
          type="submit"
          className="font-mono text-[11px] uppercase tracking-wider px-2.5 py-1 chrome-bevel bg-window-grey text-ink hover:bg-coral hover:text-cream"
          title="sign out"
        >
          ↳
        </button>
      </form>
    </div>
  );
}
