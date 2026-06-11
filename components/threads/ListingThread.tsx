"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { formatDistance } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/chrome/Button";
import { Avatar } from "@/components/profile/Avatar";
import { addListingComment } from "@/lib/actions/comments";
import { cn } from "@/lib/utils";

type Comment = {
  id: string;
  body: string;
  created_at: string;
  user_id: string;
  couple_id: string;
};

export type ProfileLite = {
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
};

export function ListingThread({
  listingId,
  coupleId,
  userId,
  initialComments,
  profiles,
}: {
  listingId: string;
  coupleId: string;
  userId: string;
  initialComments: Comment[];
  profiles: Record<string, ProfileLite>;
}) {
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`listing:${listingId}:comments`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "listing_comments",
          filter: `listing_id=eq.${listingId}`,
        },
        (payload) => {
          const row = payload.new as Comment;
          // Belt and braces: RLS already scopes realtime to our couple,
          // but check anyway since the channel filter is listing-only.
          if (row.couple_id !== coupleId) return;
          setComments((prev) => (prev.some((c) => c.id === row.id) ? prev : [...prev, row]));
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [listingId, coupleId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [comments.length]);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!body.trim()) return;
    const text = body.trim();
    setBody("");
    start(async () => {
      const res = await addListingComment({ listingId, body: text });
      if (!res.ok) {
        toast.error(res.error);
        setBody(text);
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="chrome-bevel-inset border-2 bg-cream max-h-[320px] overflow-y-auto p-2 text-ink">
        {comments.length === 0 && (
          <div className="font-mono text-[12px] text-ink/50 p-2">
            No comments yet. Say something. Comments are visible to both of you.
          </div>
        )}
        {comments.map((c) => {
          const mine = c.user_id === userId;
          const profile = profiles[c.user_id];
          const name = mine
            ? "you"
            : (profile?.display_name ?? profile?.email ?? "partner");
          return (
            <div
              key={c.id}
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
                  {c.body}
                </div>
              </div>
              <div className="font-mono text-[10px] text-ink/50">
                {name} · {timeAgo(c.created_at)}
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
          placeholder="ok hear me out on this one…"
          className="chrome-bevel-inset flex-1 border-2 bg-cream px-2 py-1 font-mono text-[13px] text-ink placeholder:text-ink/30 focus:outline-none focus:bg-white"
        />
        <Button type="submit" variant="amber" size="sm" disabled={pending}>
          {pending ? "→" : "Send"}
        </Button>
      </form>
      <p className="font-mono text-[10px] text-ink/50">
        comments are visible to both of you. swipes stay secret.
      </p>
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
