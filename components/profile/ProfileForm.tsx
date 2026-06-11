"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/chrome/Button";
import { Avatar, AVATAR_PRESETS } from "@/components/profile/Avatar";
import { updateProfile } from "@/lib/actions/profile";
import { cn } from "@/lib/utils";

export function ProfileForm({
  initialDisplayName,
  initialAvatarUrl,
}: {
  initialDisplayName: string;
  initialAvatarUrl: string | null;
}) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error("Give us a name. Any name.");
      return;
    }
    start(async () => {
      const res = await updateProfile({ displayName: displayName.trim(), avatarUrl });
      if (res.ok) toast.success("Saved. Looking sharp.");
      else toast.error(res.error);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1">
        <label htmlFor="display-name" className="font-mono text-[11px] uppercase tracking-wider text-ink/70">
          display name
        </label>
        <input
          id="display-name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={60}
          placeholder="what your partner calls you"
          className="chrome-bevel-inset w-full border-2 bg-cream px-2 py-1.5 font-mono text-[14px] text-ink placeholder:text-ink/30 focus:outline-none focus:bg-white"
        />
      </div>

      <div className="space-y-1">
        <div className="font-mono text-[11px] uppercase tracking-wider text-ink/70">avatar</div>
        <p className="font-mono text-[11px] text-ink/50">
          pick your flat-hunt persona. no uploads, no selfies, no exceptions.
        </p>
        <div className="grid grid-cols-4 gap-2 pt-1">
          {AVATAR_PRESETS.map((p) => {
            const value = `preset:${p.slug}`;
            const selected = avatarUrl === value;
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => setAvatarUrl(selected ? null : value)}
                aria-pressed={selected}
                className={cn(
                  "chrome-bevel flex flex-col items-center gap-1 px-1 py-2 transition-colors",
                  selected ? "bg-warm-amber" : "bg-window-grey hover:bg-warm-grey",
                )}
              >
                <Avatar avatarUrl={value} size={36} />
                <span className="font-mono text-[10px] leading-tight text-ink text-center">
                  {p.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <Button type="submit" variant="amber" disabled={pending}>
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
