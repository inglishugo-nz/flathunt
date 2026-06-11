"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/chrome/Button";
import type { WizardCouple } from "./types";

type Props = {
  couple: WizardCouple | null;
};

/**
 * Same copy-code / copy-link idiom as CoupleInvitePanel, compacted for the
 * wizard. Step 1 guarantees a couple exists by the time we get here, but we
 * guard anyway in case someone deep-links straight to the last step.
 */
export function StepInvite({ couple }: Props) {
  const [copied, setCopied] = useState(false);

  if (!couple) {
    return (
      <p className="font-mono text-[13px] text-ink">
        No couple yet. Go back to step 1 and we&rsquo;ll sort one out.
      </p>
    );
  }

  const isPaired = couple.status === "paired";

  function inviteUrl() {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/auth/login?code=${couple!.invite_code}`;
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(couple!.invite_code);
      setCopied(true);
      toast.success("Code copied. Stick it in WhatsApp.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Long-press to select.");
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(inviteUrl());
      toast.success("Invite link copied.");
    } catch {
      toast.error("Couldn't copy link.");
    }
  }

  return (
    <div className="space-y-4">
      {isPaired ? (
        <p className="font-sans text-[14px] text-ink leading-snug">
          Your partner is already in. Look at you two, communicating. The code
          below still works if one of you gets a new phone.
        </p>
      ) : (
        <p className="font-sans text-[14px] text-ink leading-snug">
          One swipe deck per couple. Send your partner this code (or the link)
          and the moment they join, every swipe counts double.
        </p>
      )}

      <div className="space-y-2">
        <div className="font-mono text-[11px] uppercase tracking-wider text-ink/70">invite code</div>
        <div className="chrome-bevel-inset flex items-center justify-between border-2 bg-cream px-3 py-3 font-mono text-[24px] font-bold tracking-widest text-deep-indigo">
          <span>{couple.invite_code}</span>
          <Button onClick={copyCode} variant="amber" size="sm" type="button">
            {copied ? "copied!" : "copy"}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="font-mono text-[11px] uppercase tracking-wider text-ink/70">one-click link</div>
        <div className="chrome-bevel-inset flex min-h-[48px] items-center justify-between gap-3 border-2 bg-cream px-3 py-2 font-mono text-[12px] text-deep-indigo">
          <span className="truncate">{inviteUrl()}</span>
          <Button onClick={copyLink} variant="default" size="sm" type="button">
            copy
          </Button>
        </div>
        <p className="font-mono text-[11px] text-ink/60">
          they click → magic-link login → joined. no password to forget.
        </p>
      </div>

      <p className="font-mono text-[11px] text-ink/50">
        hit finish and the deck opens. you can swipe solo while you wait; we
        bank your votes until they show up.
      </p>
    </div>
  );
}
