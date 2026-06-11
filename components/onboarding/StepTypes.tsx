"use client";

import type { PropertyType } from "./types";

const PROPERTY_TYPES: { value: PropertyType; label: string; aside: string }[] = [
  { value: "flat", label: "flat", aside: "the default state of London" },
  { value: "house", label: "house", aside: "stairs! your own front door!" },
  { value: "studio", label: "studio", aside: "bed, hob, existential clarity" },
  { value: "maisonette", label: "maisonette", aside: "a flat with notions" },
];

const DEALBREAKERS: { value: string; label: string }[] = [
  { value: "furnished", label: "furnished" },
  { value: "garden", label: "garden" },
  { value: "pets_allowed", label: "pets allowed" },
  { value: "no_ground_floor", label: "no ground floor" },
  { value: "dishwasher", label: "dishwasher" },
];

type Props = {
  types: PropertyType[];
  onTypes: (v: PropertyType[]) => void;
  dealbreakers: string[];
  onDealbreakers: (v: string[]) => void;
};

export function StepTypes({ types, onTypes, dealbreakers, onDealbreakers }: Props) {
  function toggleType(t: PropertyType) {
    onTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t]);
  }

  function toggleDealbreaker(d: string) {
    onDealbreakers(
      dealbreakers.includes(d) ? dealbreakers.filter((x) => x !== d) : [...dealbreakers, d],
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="font-mono text-[11px] uppercase tracking-wider text-ink/70">
          property_types (pick at least one)
        </div>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PROPERTY_TYPES.map((t) => (
            <label
              key={t.value}
              className="chrome-bevel flex cursor-pointer items-center gap-3 bg-warm-grey px-3 py-2 select-none"
            >
              <input
                type="checkbox"
                checked={types.includes(t.value)}
                onChange={() => toggleType(t.value)}
                className="h-4 w-4 accent-warm-amber"
              />
              <span className="font-mono text-[13px] font-bold text-ink">{t.label}</span>
              <span className="ml-auto font-mono text-[10px] text-ink/50">{t.aside}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <div className="font-mono text-[11px] uppercase tracking-wider text-ink/70">
          dealbreakers (the hill you will die on)
        </div>
        <p className="font-sans text-[13px] text-ink/70 mt-1 leading-snug">
          Tick the non-negotiables. Everything else is a negotiation you&rsquo;ll
          have in a kitchen that smells faintly of the last tenants.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DEALBREAKERS.map((d) => {
            const on = dealbreakers.includes(d.value);
            return (
              <button
                key={d.value}
                type="button"
                onClick={() => toggleDealbreaker(d.value)}
                aria-pressed={on}
                className={
                  on
                    ? "chrome-bevel-inset border-2 bg-warm-amber px-3 py-1.5 font-mono text-[12px] font-bold text-deep-indigo"
                    : "chrome-bevel bg-window-grey px-3 py-1.5 font-mono text-[12px] text-ink hover:bg-warm-grey"
                }
              >
                {on ? "✓ " : ""}
                {d.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
