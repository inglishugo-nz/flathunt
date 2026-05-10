"use client";

import Link from "next/link";
import { Window } from "@/components/chrome/Window";
import { Mascot } from "@/components/chrome/Mascot";
import { Button } from "@/components/chrome/Button";

export default function ErrorBoundary({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="crt relative min-h-screen p-4 md:p-8 flex items-center justify-center">
      <div className="w-full max-w-md">
        <Window icon="💥" title="UNHANDLED_EXCEPTION.dlg" variant="coral">
          <div className="space-y-3 text-ink">
            <div className="flex items-start gap-3">
              <Mascot mood="judging" size={88} />
              <div>
                <div className="font-display font-bold text-[22px] leading-tight">Pidgey is concerned.</div>
                <div className="font-mono text-[11px] text-ink/70 mt-1 break-all">{error.message}</div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button variant="default" onClick={reset}>Retry</Button>
              <Link href="/">
                <Button variant="amber">Home</Button>
              </Link>
            </div>
          </div>
        </Window>
      </div>
    </div>
  );
}
