"use client";

import { Button } from "@/components/chrome/Button";

type Mood = "neutral" | "match" | "tired" | "judging";

/** One verdict line per budget bracket. The mascot in the header reacts too. */
export function budgetVerdict(maxRent: number, minBeds: number): { line: string; mood: Mood } {
  if (minBeds >= 3 && maxRent < 2400) {
    return { line: "three bedrooms at that price. in London. pidgey admires the optimism.", mood: "judging" };
  }
  if (maxRent < 1500) return { line: "ambitious. we respect it.", mood: "judging" };
  if (maxRent < 2000) return { line: "tight but real. zone 3 is about to become your personality.", mood: "neutral" };
  if (maxRent < 2700) return { line: "the London classic: forty viewings, three contenders.", mood: "neutral" };
  if (maxRent < 3500) return { line: "comfortable. agents will start calling you 'mate'.", mood: "neutral" };
  return { line: "at this number, the flats find you.", mood: "match" };
}

const formatGBP = (n: number) => `£${n.toLocaleString("en-GB")}`;

type Props = {
  minRent: number;
  maxRent: number;
  minBeds: number;
  maxBeds: number;
  onMinRent: (v: number) => void;
  onMaxRent: (v: number) => void;
  onMinBeds: (v: number) => void;
  onMaxBeds: (v: number) => void;
};

export function StepBudget({
  minRent,
  maxRent,
  minBeds,
  maxBeds,
  onMinRent,
  onMaxRent,
  onMinBeds,
  onMaxBeds,
}: Props) {
  const verdict = budgetVerdict(maxRent, minBeds);

  return (
    <div className="space-y-5">
      <p className="font-sans text-[14px] text-ink leading-snug">
        What are you actually willing to pay? Be honest. The deck only shows
        flats inside this range, so lying here only wastes your own thumbs.
      </p>

      <div className="space-y-4">
        <RentSlider
          label="min_rent (pcm)"
          value={minRent}
          min={500}
          max={6000}
          onChange={(v) => onMinRent(Math.min(v, maxRent - 100))}
        />
        <RentSlider
          label="max_rent (pcm)"
          value={maxRent}
          min={600}
          max={6000}
          onChange={(v) => onMaxRent(Math.max(v, minRent + 100))}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <BedStepper
          label="min_bedrooms"
          value={minBeds}
          onChange={(v) => onMinBeds(Math.min(Math.max(v, 1), maxBeds))}
        />
        <BedStepper
          label="max_bedrooms"
          value={maxBeds}
          onChange={(v) => onMaxBeds(Math.max(Math.min(v, 4), minBeds))}
        />
      </div>

      <div className="chrome-bevel-inset border-2 bg-cream px-3 py-2">
        <div className="font-mono text-[11px] uppercase tracking-wider text-ink/50">verdict.log</div>
        <div className="font-mono text-[13px] text-ink mt-0.5">
          {formatGBP(minRent)} to {formatGBP(maxRent)} pcm,{" "}
          {minBeds === maxBeds ? `${minBeds} bed` : `${minBeds} to ${maxBeds} beds`}:{" "}
          <span className="font-bold">{verdict.line}</span>
        </div>
      </div>
    </div>
  );
}

function RentSlider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-[11px] uppercase tracking-wider text-ink/70">{label}</span>
        <span className="font-mono text-[15px] font-bold text-ink">{formatGBP(value)} pcm</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={50}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-warm-amber"
      />
    </label>
  );
}

function BedStepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="font-mono text-[11px] uppercase tracking-wider text-ink/70">{label}</div>
      <div className="mt-1 flex items-center gap-2">
        <Button type="button" size="sm" onClick={() => onChange(value - 1)} aria-label={`decrease ${label}`}>
          -
        </Button>
        <span className="chrome-bevel-inset min-w-[44px] border-2 bg-cream px-3 py-1 text-center font-mono text-[15px] font-bold text-ink">
          {value}
        </span>
        <Button type="button" size="sm" onClick={() => onChange(value + 1)} aria-label={`increase ${label}`}>
          +
        </Button>
      </div>
    </div>
  );
}
