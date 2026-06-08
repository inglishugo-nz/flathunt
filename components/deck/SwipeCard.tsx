"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { ExternalLink } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";

export type DeckListing = {
  id: string;
  title: string | null;
  address: string | null;
  postcode: string | null;
  price_pcm: number;
  bedrooms: number | null;
  bathrooms: number | null;
  property_type: string | null;
  photos: string[] | null;
  sources?: { source: string; source_url: string }[] | null;
};

type Props = {
  listing: DeckListing;
  positionFromTop: number;
  isTop: boolean;
  onSwipe: (dir: "left" | "right" | "super") => void;
};

const SWIPE_THRESHOLD = 110;

export function SwipeCard({ listing, positionFromTop, isTop, onSwipe }: Props) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-200, 0, 200], [-12, 0, 12]);
  const yesOpacity = useTransform(x, [40, 140], [0, 1]);
  const nopeOpacity = useTransform(x, [-140, -40], [1, 0]);
  const superOpacity = useTransform(y, [-140, -40], [1, 0]);

  const [photoIdx, setPhotoIdx] = useState(0);
  const photos = (listing.photos ?? []).filter(Boolean);
  const photo = photos[photoIdx];

  function onDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (info.offset.y < -SWIPE_THRESHOLD) {
      onSwipe("super");
      return;
    }
    if (info.offset.x > SWIPE_THRESHOLD) {
      onSwipe("right");
      return;
    }
    if (info.offset.x < -SWIPE_THRESHOLD) {
      onSwipe("left");
    }
  }

  return (
    <motion.div
      style={{
        x,
        y,
        rotate,
        zIndex: 10 - positionFromTop,
        scale: 1 - positionFromTop * 0.04,
        translateY: positionFromTop * 8,
      }}
      drag={isTop}
      dragElastic={0.6}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      onDragEnd={onDragEnd}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1 }}
      exit={{
        opacity: 0,
        x: x.get() > 50 ? 600 : x.get() < -50 ? -600 : 0,
        y: y.get() < -50 ? -600 : 0,
        transition: { duration: 0.25 },
      }}
      className={cn(
        "absolute inset-0 chrome-bevel bg-window-grey overflow-hidden flex flex-col",
        "shadow-chrome-lg",
        isTop ? "cursor-grab active:cursor-grabbing" : "pointer-events-none",
      )}
    >
      <div className="flex items-center justify-between bg-gradient-to-r from-deep-indigo-2 to-[#4A3F7A] px-2 py-1 font-mono text-[12px] font-bold text-cream">
        <span className="truncate">📁 {(listing.address ?? listing.title ?? "Listing").slice(0, 48)}</span>
        <span className="text-warm-amber">{listing.postcode ?? "—"}</span>
      </div>

      <div className="relative flex-1 bg-deep-indigo">
        {photo ? (
          <Image
            src={photo}
            alt={listing.address ?? "Listing"}
            fill
            sizes="(max-width: 768px) 100vw, 480px"
            className="object-cover"
            priority
          />
        ) : (
          <div className="flex h-full items-center justify-center text-cream/40 font-mono text-[12px]">
            no photo on file
          </div>
        )}

        {photos.length > 1 && (
          <div className="absolute top-2 left-2 right-2 flex gap-1">
            {photos.slice(0, 8).map((_, i) => (
              <button
                key={i}
                aria-label={`photo ${i + 1}`}
                onClick={() => setPhotoIdx(i)}
                className={cn(
                  "h-1 flex-1 transition-colors",
                  i === photoIdx ? "bg-warm-amber" : "bg-cream/30",
                )}
              />
            ))}
          </div>
        )}

        <motion.div
          style={{ opacity: yesOpacity }}
          className="absolute top-6 left-6 -rotate-12 border-4 border-mint px-3 py-1 font-display font-bold text-mint text-[26px]"
        >
          YES
        </motion.div>
        <motion.div
          style={{ opacity: nopeOpacity }}
          className="absolute top-6 right-6 rotate-12 border-4 border-coral px-3 py-1 font-display font-bold text-coral text-[26px]"
        >
          NOPE
        </motion.div>
        <motion.div
          style={{ opacity: superOpacity }}
          className="absolute top-1/3 left-1/2 -translate-x-1/2 border-4 border-sky px-4 py-1.5 font-display font-bold text-sky text-[24px]"
        >
          ★ SUPER
        </motion.div>
      </div>

      <div className="bg-window-grey p-3 text-ink">
        <div className="flex items-baseline justify-between">
          <div className="font-display text-[22px] font-bold">{formatPrice(listing.price_pcm)}<span className="text-[14px] font-mono">/mo</span></div>
          <div className="font-mono text-[12px] text-ink/70">
            {listing.bedrooms ?? "?"} bed{listing.bedrooms === 1 ? "" : "s"}
            {listing.bathrooms ? ` · ${listing.bathrooms} bath` : ""}
            {listing.property_type ? ` · ${listing.property_type}` : ""}
          </div>
        </div>
        <div className="mt-1.5 font-sans text-[13px] truncate">{listing.address ?? listing.title ?? "—"}</div>
        {listing.sources && listing.sources.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {listing.sources.map((s) => (
              <a
                key={s.source_url}
                href={s.source_url}
                target="_blank"
                rel="noreferrer"
                className="chrome-bevel inline-flex items-center gap-1 bg-warm-amber/30 px-2 py-0.5 font-mono text-[11px] text-ink hover:bg-warm-amber"
                onClick={(e) => e.stopPropagation()}
              >
                {s.source} <ExternalLink size={10} />
              </a>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
