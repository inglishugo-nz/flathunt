"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/chrome/Button";
import { Mascot } from "@/components/chrome/Mascot";
import { formatPrice } from "@/lib/utils";

export type MatchedListing = {
  matchId: string;
  id: string;
  title: string | null;
  address: string | null;
  postcode: string | null;
  price_pcm: number;
  bedrooms: number | null;
  photos: string[] | null;
};

export function MatchModal({ listing, onClose }: { listing: MatchedListing; onClose: () => void }) {
  const photo = (listing.photos ?? []).find(Boolean);
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-deep-indigo/80 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        initial={{ scale: 0.6, rotate: -8 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 240, damping: 18 }}
        className="chrome-bevel bg-window-grey w-full max-w-md shadow-chrome-lg"
      >
        <div className="flex items-center justify-between bg-gradient-to-r from-warm-amber to-warm-amber-2 px-2 py-1.5 font-mono text-[14px] font-bold text-deep-indigo">
          <span>★ MATCH.exe — System notification</span>
          <button onClick={onClose} className="hover:bg-deep-indigo/20 px-1" aria-label="close">×</button>
        </div>
        <div className="p-4 text-ink space-y-3">
          <div className="flex items-start gap-3">
            <Mascot mood="match" size={72} />
            <div className="flex-1">
              <div className="font-mono text-[11px] uppercase tracking-wider text-ink/60">Both right ✓</div>
              <div className="font-display text-[24px] font-bold leading-tight">It&rsquo;s a match.</div>
              <div className="font-mono text-[12px] text-ink/70 mt-1">
                You both swiped right. Maybe this is the one.
              </div>
            </div>
          </div>
          <div className="chrome-bevel-inset border-2 bg-cream">
            {photo ? (
              <div className="relative aspect-[4/3]">
                <Image
                  src={photo}
                  alt={listing.address ?? "Match"}
                  fill
                  sizes="(max-width: 768px) 100vw, 380px"
                  className="object-cover"
                />
              </div>
            ) : null}
            <div className="p-3">
              <div className="font-display text-[18px] font-bold">
                {formatPrice(listing.price_pcm)}<span className="font-mono text-[12px]">/mo</span> ·
                {" "}{listing.bedrooms ?? "?"} bed
              </div>
              <div className="text-[13px] mt-0.5">{listing.address ?? listing.title ?? "—"}</div>
              <div className="font-mono text-[11px] text-ink/60 mt-0.5">{listing.postcode ?? ""}</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Button onClick={onClose} variant="default" size="md">Keep swiping</Button>
            <Link href={`/desk/matches/${listing.matchId}`}>
              <Button variant="amber" size="md">Open match room →</Button>
            </Link>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
