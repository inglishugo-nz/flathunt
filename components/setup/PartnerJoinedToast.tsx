"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

/**
 * Phase 1 socks-off moment, part 1: when partner B joins via invite code,
 * partner A's /desk page receives a Realtime event and shows the
 * "Holly has joined" sticky toast without a refresh.
 */
export function PartnerJoinedToast({ coupleId, userId }: { coupleId: string; userId: string }) {
  const router = useRouter();
  const seen = useRef(false);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`couple:${coupleId}:members`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "couple_members",
          filter: `couple_id=eq.${coupleId}`,
        },
        (payload) => {
          const row = payload.new as { user_id: string; role: string };
          if (row.user_id === userId || seen.current) return;
          seen.current = true;
          toast.success("Partner joined! 🎉", {
            description: "Sticky note pinned to the desktop.",
            duration: 6000,
          });
          router.refresh();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [coupleId, userId, router]);

  return null;
}
