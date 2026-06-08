"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/chrome/Button";
import { setMatchStatus } from "@/lib/actions/matches";
import { cn } from "@/lib/utils";

const STATUSES = ["new", "viewed", "shortlisted", "booked", "dead"] as const;
type Status = (typeof STATUSES)[number];

export function MatchStatusButtons({ matchId, current }: { matchId: string; current: Status }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="font-mono text-[10px] uppercase tracking-wider text-cream/60">status:</span>
      {STATUSES.map((s) => (
        <Button
          key={s}
          variant={s === current ? "amber" : s === "dead" ? "coral" : "default"}
          size="sm"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await setMatchStatus({ matchId, status: s });
              if (res.ok) toast.success(`Status: ${s}`);
              else toast.error(res.error);
            })
          }
          className={cn(s === current && "ring-2 ring-cream/50 ring-offset-1 ring-offset-deep-indigo")}
        >
          {s}
        </Button>
      ))}
    </div>
  );
}
