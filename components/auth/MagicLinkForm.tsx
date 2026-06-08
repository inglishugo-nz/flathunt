"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/chrome/Button";

export function MagicLinkForm({ joinCode }: { joinCode?: string }) {
  const [email, setEmail] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.includes("@")) {
      toast.error("That doesn't look like an email.");
      return;
    }
    startTransition(async () => {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        toast.error("Supabase env not set — see DEPLOY.md.");
        return;
      }
      const supabase = createClient();
      const redirectTo = new URL("/auth/callback", window.location.origin);
      if (joinCode) redirectTo.searchParams.set("next", `/auth/join/${joinCode}`);
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: redirectTo.toString() },
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      router.replace(`/auth/login?sent=1${joinCode ? `&code=${joinCode}` : ""}`);
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block font-mono text-[11px] uppercase tracking-wider text-ink/70">
        EMAIL.txt
      </label>
      <input
        type="email"
        required
        autoComplete="email"
        autoFocus
        placeholder="you@somewhere.co.uk"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="chrome-bevel-inset w-full border-2 bg-cream px-3 py-2 font-mono text-[14px] text-ink placeholder:text-ink/30 focus:outline-none focus:bg-white"
      />
      <Button variant="amber" size="lg" type="submit" disabled={pending} className="w-full">
        {pending ? "→ sending…" : "▸ Send me the magic link"}
      </Button>
    </form>
  );
}
