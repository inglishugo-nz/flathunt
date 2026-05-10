"use client";

import dynamic from "next/dynamic";

/**
 * mapbox-gl touches `window` at import time so it can't render on the
 * server. This thin client wrapper does the dynamic import so the
 * server-rendered page never tries to load it.
 */
const PinMap = dynamic(() => import("./PinMap").then((m) => m.PinMap), {
  ssr: false,
  loading: () => (
    <div className="h-[60vh] bg-deep-indigo-2 flex items-center justify-center font-mono text-cream/60 text-[12px]">
      → loading map…
    </div>
  ),
});

type Pin = {
  id: string;
  label: string;
  address: string | null;
  lat: number;
  lng: number;
  mode: "transit" | "walk" | "cycle" | "driving";
  max_minutes: number;
  color: string;
  owner_user_id: string | null;
};

export function PinMapClient(props: { pins: Pin[]; coupleId: string; userId: string; mapboxToken: string }) {
  return <PinMap {...props} />;
}
