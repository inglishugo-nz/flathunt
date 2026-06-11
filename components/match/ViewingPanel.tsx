"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Window } from "@/components/chrome/Window";
import { Button } from "@/components/chrome/Button";
import { Sticker } from "@/components/chrome/Sticker";
import { draftEnquiry } from "@/lib/actions/concierge";
import { buildViewingIcs } from "@/lib/concierge/ics";
import { buildMailtoUrl } from "@/lib/concierge/adapters";
import type { EnquiryEmail } from "@/lib/concierge/enquiry";

type Draft = {
  enquiry: EnquiryEmail;
  followUp: EnquiryEmail;
  listingAddress: string;
};

export function ViewingPanel({ matchId, address }: { matchId: string; address: string }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [tab, setTab] = useState<"enquiry" | "followUp">("enquiry");
  const [pending, start] = useTransition();
  const [viewingAt, setViewingAt] = useState("");
  const [duration, setDuration] = useState(30);

  function openDraft() {
    if (draft) {
      setModalOpen(true);
      return;
    }
    start(async () => {
      const res = await draftEnquiry({ matchId });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setDraft({ enquiry: res.enquiry, followUp: res.followUp, listingAddress: res.listingAddress });
      setModalOpen(true);
    });
  }

  async function copyEmail(email: EnquiryEmail) {
    try {
      await navigator.clipboard.writeText(`Subject: ${email.subject}\n\n${email.body}`);
      toast.success("Copied. Paste it wherever the agent lives.");
    } catch {
      toast.error("Couldn't reach the clipboard. Select and copy manually.");
    }
  }

  function downloadIcs() {
    if (!viewingAt) {
      toast.error("Pick a date and time first.");
      return;
    }
    let ics: string;
    try {
      ics = buildViewingIcs({
        title: `Flat viewing: ${address}`,
        address,
        startsAt: viewingAt,
        durationMins: duration,
        notes: "Booked via FlatWhiteHunt. Ask about: available-from date, bills, council tax band. Check ceilings for damp.",
      });
    } catch {
      toast.error("That date didn't parse. Try again.");
      return;
    }
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "flat-viewing.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success("Calendar file downloaded. Open it and both of you are booked.");
  }

  const active = draft ? (tab === "enquiry" ? draft.enquiry : draft.followUp) : null;

  return (
    <>
      <Window icon="📅" title="BookViewing.exe" variant="sky">
        <div className="space-y-3">
          <p className="font-mono text-[12px] text-ink/70 leading-snug">
            The concierge writes the agent email so you don&rsquo;t have to. You stay on send.
          </p>

          <Button variant="amber" size="sm" className="w-full" onClick={openDraft} disabled={pending}>
            {pending ? "Drafting…" : "Draft enquiry email"}
          </Button>

          <div className="chrome-bevel-inset border-2 bg-cream p-2 space-y-2">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wide text-ink/60">
              Got a slot? Lock it in
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="datetime-local"
                value={viewingAt}
                onChange={(e) => setViewingAt(e.target.value)}
                aria-label="Viewing date and time"
                className="chrome-bevel-inset min-w-0 flex-1 border-2 bg-white px-2 py-1 font-mono text-[12px] text-ink focus:outline-none"
              />
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                aria-label="Viewing duration"
                className="chrome-bevel-inset border-2 bg-white px-2 py-1 font-mono text-[12px] text-ink focus:outline-none"
              >
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
              </select>
            </div>
            <Button size="sm" className="w-full" onClick={downloadIcs}>
              Add to calendar (.ics)
            </Button>
          </div>

          <Sticker variant="sky" rotate={1.5} className="block">
            Auto-send needs a Gmail hookup: see <code>lib/concierge/adapters.ts</code> for the plug-in seam.
          </Sticker>
        </div>
      </Window>

      {modalOpen && draft && active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-deep-indigo/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Drafted enquiry email"
          onClick={() => setModalOpen(false)}
        >
          <div className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <Window
              icon="✉️"
              title="DraftEnquiry.eml"
              variant="amber"
              status="Generated locally from your match. Nothing sent until you hit send."
            >
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={tab === "enquiry" ? "amber" : "default"}
                    onClick={() => setTab("enquiry")}
                  >
                    Enquiry
                  </Button>
                  <Button
                    size="sm"
                    variant={tab === "followUp" ? "amber" : "default"}
                    onClick={() => setTab("followUp")}
                  >
                    3-day chase
                  </Button>
                </div>

                <div className="chrome-bevel-inset border-2 bg-cream p-2 font-mono text-[12px] text-ink">
                  <span className="font-bold">Subject:</span> {active.subject}
                </div>
                <pre className="chrome-bevel-inset max-h-[40vh] overflow-y-auto border-2 bg-cream p-3 font-mono text-[12px] leading-relaxed text-ink whitespace-pre-wrap">
                  {active.body}
                </pre>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="amber" onClick={() => copyEmail(active)}>
                    Copy
                  </Button>
                  <a
                    href={buildMailtoUrl({ subject: active.subject, body: active.body })}
                    className="chrome-bevel inline-flex items-center bg-window-grey px-3 py-1 font-mono text-[12px] font-bold uppercase tracking-wide text-ink hover:bg-warm-grey"
                  >
                    Open in email app
                  </a>
                  <Button size="sm" variant="ghost" className="ml-auto text-ink" onClick={() => setModalOpen(false)}>
                    Close
                  </Button>
                </div>
              </div>
            </Window>
          </div>
        </div>
      )}
    </>
  );
}
