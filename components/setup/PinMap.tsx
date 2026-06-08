"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { toast } from "sonner";
import { Button } from "@/components/chrome/Button";
import { addPin, deletePin, updatePin } from "@/lib/actions/pins";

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

type Props = {
  pins: Pin[];
  coupleId: string;
  userId: string;
  mapboxToken: string;
};

const LONDON_CENTER: [number, number] = [-0.1278, 51.5074];

export function PinMap({ pins, mapboxToken, userId }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [editing, setEditing] = useState<Pin | null>(null);
  const [adding, setAdding] = useState<{ lat: number; lng: number } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (!mapboxToken || !containerRef.current) return;
    mapboxgl.accessToken = mapboxToken;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: LONDON_CENTER,
      zoom: 11,
      attributionControl: false,
    });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-left");
    map.on("click", (e) => {
      setAdding({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      setEditing(null);
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [mapboxToken]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const m of markersRef.current) m.remove();
    markersRef.current = [];

    for (const pin of pins) {
      const el = document.createElement("button");
      el.className =
        "flex h-8 min-w-8 items-center gap-1 rounded-none border-2 border-black px-2 font-mono text-[11px] font-bold cursor-pointer";
      el.style.background = pin.color;
      el.style.color = "#1A1A1A";
      el.style.boxShadow = "2px 2px 0 rgba(0,0,0,0.6)";
      el.title = pin.label;
      el.innerHTML = `<span>${pin.label}</span><span style="opacity:.7">${pin.max_minutes}m</span>`;
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setEditing(pin);
        setAdding(null);
      });
      const marker = new mapboxgl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([pin.lng, pin.lat])
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [pins]);

  function onSubmitNew(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!adding) return;
    const fd = new FormData(e.currentTarget);
    const label = String(fd.get("label") ?? "").trim();
    if (!label) {
      toast.error("Give it a label.");
      return;
    }
    const mode = String(fd.get("mode") ?? "transit") as Pin["mode"];
    const maxMinutes = Number(fd.get("max_minutes") ?? 30);
    const shared = fd.get("shared") === "on";
    const color = String(fd.get("color") ?? "#FFB347");
    start(async () => {
      const res = await addPin({
        label,
        address: null,
        lat: adding.lat,
        lng: adding.lng,
        mode,
        maxMinutes,
        color,
        shared,
      });
      if (res.ok) {
        toast.success(`Pinned: ${label}`);
        setAdding(null);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  function onUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const res = await updatePin({
        id: editing.id,
        label: String(fd.get("label") ?? editing.label).trim(),
        mode: String(fd.get("mode") ?? editing.mode) as Pin["mode"],
        maxMinutes: Number(fd.get("max_minutes") ?? editing.max_minutes),
        color: String(fd.get("color") ?? editing.color),
        shared: fd.get("shared") === "on",
      });
      if (res.ok) {
        toast.success("Saved.");
        setEditing(null);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  function onDelete() {
    if (!editing) return;
    start(async () => {
      const res = await deletePin(editing.id);
      if (res.ok) {
        toast.success("Removed.");
        setEditing(null);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <div className="relative">
      <div ref={containerRef} className="h-[60vh] w-full bg-deep-indigo-2" />
      {(adding || editing) && (
        <div className="absolute right-2 top-2 z-10 w-[300px] chrome-bevel bg-window-grey shadow-chrome">
          <div className="flex items-center justify-between bg-gradient-to-r from-deep-indigo-2 to-[#4A3F7A] px-2 py-1 font-mono text-[12px] font-bold text-cream">
            <span>{adding ? "📍 New_pin.dialog" : `✎ Edit_pin: ${editing?.label}`}</span>
            <button
              onClick={() => {
                setAdding(null);
                setEditing(null);
              }}
              className="text-cream/70 hover:text-cream"
              aria-label="close"
            >
              ×
            </button>
          </div>
          <form
            onSubmit={adding ? onSubmitNew : onUpdate}
            className="space-y-3 p-3 text-ink"
          >
            <Field label="Label">
              <input
                name="label"
                required
                defaultValue={editing?.label ?? ""}
                placeholder="e.g. Hugo's office"
                className="chrome-bevel-inset w-full border-2 bg-cream px-2 py-1 font-mono text-[13px]"
              />
            </Field>
            <Field label="Travel mode">
              <select
                name="mode"
                defaultValue={editing?.mode ?? "transit"}
                className="chrome-bevel-inset w-full border-2 bg-cream px-2 py-1 font-mono text-[13px]"
              >
                <option value="transit">Public transport</option>
                <option value="cycle">Cycle</option>
                <option value="walk">Walk</option>
                <option value="driving">Driving</option>
              </select>
            </Field>
            <Field label="Max minutes">
              <input
                type="number"
                name="max_minutes"
                min={5}
                max={120}
                defaultValue={editing?.max_minutes ?? 30}
                className="chrome-bevel-inset w-full border-2 bg-cream px-2 py-1 font-mono text-[13px]"
              />
            </Field>
            <Field label="Colour">
              <select
                name="color"
                defaultValue={editing?.color ?? "#FFB347"}
                className="chrome-bevel-inset w-full border-2 bg-cream px-2 py-1 font-mono text-[13px]"
              >
                <option value="#FFB347">amber</option>
                <option value="#FF6B6B">coral</option>
                <option value="#56CCF2">sky</option>
                <option value="#7DDBA1">mint</option>
              </select>
            </Field>
            <label className="flex items-center gap-2 font-mono text-[12px]">
              <input
                type="checkbox"
                name="shared"
                defaultChecked={editing ? editing.owner_user_id === null : false}
              />
              Shared (both partners)
            </label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="amber" size="sm" disabled={pending}>
                {pending ? "→" : adding ? "Save pin" : "Update"}
              </Button>
              {editing && editing.owner_user_id !== null && editing.owner_user_id !== userId ? (
                <span className="font-mono text-[10px] text-ink/60 self-center">partner&rsquo;s pin</span>
              ) : editing ? (
                <Button type="button" variant="coral" size="sm" onClick={onDelete} disabled={pending}>
                  Delete
                </Button>
              ) : null}
            </div>
          </form>
        </div>
      )}
      <div className="border-t-4 border-warm-amber/40 bg-deep-indigo-2 px-3 py-2 font-mono text-[11px] text-cream/80">
        Click anywhere on the map to drop a pin. {pins.length} pin{pins.length === 1 ? "" : "s"} so far.
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="font-mono text-[10px] uppercase tracking-wider text-ink/70 block">{label}</span>
      <div className="mt-0.5">{children}</div>
    </label>
  );
}
