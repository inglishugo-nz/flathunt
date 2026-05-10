"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Window } from "@/components/chrome/Window";
import { Button } from "@/components/chrome/Button";
import { createCouple } from "@/lib/actions/couples";

export function CreateCouplePanel() {
  const [name, setName] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    start(async () => {
      const fd = new FormData();
      if (name.trim()) fd.set("name", name.trim());
      const res = await createCouple(fd);
      if (res.ok) {
        toast.success("Couple created. Now invite your partner.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Window icon="🆕" title="NewCouple.app" status="Create the couple, then invite your partner">
      <form onSubmit={submit} className="space-y-4">
        <p className="font-sans text-[14px] text-ink leading-snug">
          You go first. Create the couple, then share the 6-letter invite code with your partner.
          They sign in and join. From that moment, you both share a swipe deck.
        </p>
        <label className="block">
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink/70">Couple_name.txt (optional)</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. The Bakers"
            className="chrome-bevel-inset mt-1 w-full border-2 bg-cream px-3 py-2 font-mono text-[14px] text-ink placeholder:text-ink/30 focus:outline-none focus:bg-white"
          />
        </label>
        <Button type="submit" variant="amber" size="lg" disabled={pending} className="w-full">
          {pending ? "→ creating…" : "▸ Create couple"}
        </Button>
      </form>
    </Window>
  );
}
