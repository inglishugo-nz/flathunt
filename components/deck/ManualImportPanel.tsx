"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Window } from "@/components/chrome/Window";
import { Button } from "@/components/chrome/Button";
import { importListingByUrl } from "@/lib/actions/listings";

export function ManualImportPanel() {
  const [url, setUrl] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!url.match(/^https?:\/\//)) {
      toast.error("Paste a full URL.");
      return;
    }
    start(async () => {
      const res = await importListingByUrl({ url });
      if (res.ok) {
        toast.success("Imported. Card added to your deck.");
        setUrl("");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Window icon="↘" title="ManualImport.dlg — paste a Rightmove / Zoopla / OpenRent URL">
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.rightmove.co.uk/properties/123…"
          className="chrome-bevel-inset flex-1 border-2 bg-cream px-3 py-2 font-mono text-[13px] text-ink placeholder:text-ink/30 focus:outline-none focus:bg-white"
        />
        <Button type="submit" variant="amber" disabled={pending}>
          {pending ? "→ scraping…" : "▸ Import"}
        </Button>
      </form>
      <p className="font-mono text-[11px] text-ink/60 mt-2">
        We fire a single Apify run, normalise the payload, dedupe across platforms. ~5–10 seconds.
      </p>
    </Window>
  );
}
