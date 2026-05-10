"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Window } from "@/components/chrome/Window";
import { Sticker } from "@/components/chrome/Sticker";
import { Button } from "@/components/chrome/Button";

export function CoupleInvitePanel({ inviteCode }: { inviteCode: string }) {
  const [copied, setCopied] = useState(false);

  function inviteUrl() {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/auth/login?code=${inviteCode}`;
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(inviteCode);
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
    <Window
      icon="📨"
      title="Invite.app — Get your partner in here"
      variant="amber"
      status="Send the code OR the link. Whichever's easier."
    >
      <div className="grid gap-6 md:grid-cols-[1fr_auto_1fr] md:items-center">
        <div className="space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-wider text-ink/70">Invite code</div>
          <div className="chrome-bevel-inset border-2 bg-cream px-3 py-3 font-mono text-[28px] font-bold tracking-widest text-deep-indigo flex items-center justify-between">
            <span>{inviteCode}</span>
            <Button onClick={copyCode} variant="amber" size="sm" type="button">
              {copied ? "copied!" : "copy"}
            </Button>
          </div>
          <p className="font-mono text-[11px] text-ink/60">
            Send this to your partner. They visit the site, click &ldquo;Join&rdquo;, paste this code.
          </p>
        </div>

        <Sticker variant="coral" rotate={4} className="self-center hidden md:block">
          OR ↘
        </Sticker>

        <div className="space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-wider text-ink/70">One-click link</div>
          <div className="chrome-bevel-inset border-2 bg-cream px-3 py-3 font-mono text-[12px] text-deep-indigo break-all min-h-[52px] flex items-center justify-between gap-3">
            <span className="truncate">{inviteUrl()}</span>
            <Button onClick={copyLink} variant="default" size="sm" type="button">copy</Button>
          </div>
          <p className="font-mono text-[11px] text-ink/60">
            They click → magic-link login → joined.
          </p>
        </div>
      </div>
    </Window>
  );
}
