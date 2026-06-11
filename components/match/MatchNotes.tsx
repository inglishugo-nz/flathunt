"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { formatDistance } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/chrome/Button";
import { Avatar } from "@/components/profile/Avatar";
import { addMatchNote } from "@/lib/actions/matches";
import { cn } from "@/lib/utils";

type Note = {
  id: string;
  body: string;
  created_at: string;
  user_id: string;
};

type ProfileLite = {
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
};

export function MatchNotes({
  matchId,
  userId,
  initialNotes,
  profiles,
}: {
  matchId: string;
  userId: string;
  initialNotes: Note[];
  profiles: Record<string, ProfileLite>;
}) {
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`match:${matchId}:notes`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "match_notes",
          filter: `match_id=eq.${matchId}`,
        },
        async (payload) => {
          const row = payload.new as Note;
          // Don't double-add if it's our own optimistic note.
          setNotes((prev) => (prev.some((n) => n.id === row.id) ? prev : [...prev, row]));
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [notes.length]);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!body.trim()) return;
    const text = body.trim();
    setBody("");
    start(async () => {
      const res = await addMatchNote({ matchId, body: text });
      if (!res.ok) {
        toast.error(res.error);
        setBody(text);
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="chrome-bevel-inset border-2 bg-cream max-h-[320px] overflow-y-auto p-2 text-ink">
        {notes.length === 0 && (
          <div className="font-mono text-[12px] text-ink/50 p-2">
            No notes yet. Type something. Your partner sees it instantly.
          </div>
        )}
        {notes.map((n) => {
          const mine = n.user_id === userId;
          const profile = profiles[n.user_id];
          const name = mine
            ? "you"
            : (profile?.display_name ?? profile?.email ?? "partner");
          return (
            <div
              key={n.id}
              className={cn("flex flex-col gap-0.5 mb-2", mine ? "items-end" : "items-start")}
            >
              <div className={cn("flex max-w-[85%] items-end gap-1.5", mine && "flex-row-reverse")}>
                <Avatar avatarUrl={profile?.avatar_url} size={22} title={name} />
                <div
                  className={cn(
                    "chrome-bevel px-2 py-1 font-mono text-[13px] whitespace-pre-wrap break-words",
                    mine ? "bg-warm-amber text-ink" : "bg-window-grey text-ink",
                  )}
                >
                  {n.body}
                </div>
              </div>
              <div className="font-mono text-[10px] text-ink/50">
                {name} · {timeAgo(n.created_at)}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="this kitchen is grim…"
          className="chrome-bevel-inset flex-1 border-2 bg-cream px-2 py-1 font-mono text-[13px] text-ink placeholder:text-ink/30 focus:outline-none focus:bg-white"
        />
        <Button type="submit" variant="amber" size="sm" disabled={pending}>
          {pending ? "→" : "Send"}
        </Button>
      </form>
    </div>
  );
}

function timeAgo(iso: string) {
  try {
    return formatDistance(new Date(iso), new Date(), { addSuffix: true });
  } catch {
    return "";
  }
}
