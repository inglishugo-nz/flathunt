"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/chrome/Button";
import { joinCouple } from "@/lib/actions/couples";

export function JoinFromInvite({ code }: { code: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function go() {
    start(async () => {
      const res = await joinCouple(code);
      if (res.ok) {
        toast.success("Paired ✓");
        router.replace("/desk");
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <div className="flex gap-2 pt-2">
      <Button variant="amber" size="lg" onClick={go} disabled={pending}>
        {pending ? "→ joining…" : "▸ Join this couple"}
      </Button>
      <Button variant="ghost" size="lg" onClick={() => router.replace("/desk")}>
        Cancel
      </Button>
    </div>
  );
}
