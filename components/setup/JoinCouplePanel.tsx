"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Window } from "@/components/chrome/Window";
import { Button } from "@/components/chrome/Button";
import { isValidInviteCode, normaliseInviteCode } from "@/lib/invite-code";
import { joinCouple } from "@/lib/actions/couples";

export function JoinCouplePanel() {
  const [code, setCode] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const c = normaliseInviteCode(code);
    if (!isValidInviteCode(c)) {
      toast.error("Invite codes look like ABC-D23.");
      return;
    }
    start(async () => {
      const res = await joinCouple(c);
      if (res.ok) {
        toast.success("Joined. Welcome to the desktop.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Window icon="🤝" title="JoinCouple.app" variant="amber" status="Already got a code from your partner?">
      <form onSubmit={submit} className="space-y-4">
        <p className="font-sans text-[14px] text-ink leading-snug">
          Got an invite code? Type it here and we&rsquo;ll wire you up to your partner.
        </p>
        <label className="block">
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink/70">Invite_code.txt</span>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ABC-D23"
            className="chrome-bevel-inset mt-1 w-full border-2 bg-cream px-3 py-2 font-mono text-[18px] tracking-wider text-ink placeholder:text-ink/30 focus:outline-none focus:bg-white"
            maxLength={7}
            autoComplete="off"
          />
        </label>
        <Button type="submit" variant="default" size="lg" disabled={pending} className="w-full">
          {pending ? "→ joining…" : "▸ Join couple"}
        </Button>
      </form>
    </Window>
  );
}
