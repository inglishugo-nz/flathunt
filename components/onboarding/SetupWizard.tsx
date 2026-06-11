"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Window } from "@/components/chrome/Window";
import { Button } from "@/components/chrome/Button";
import { Mascot } from "@/components/chrome/Mascot";
import { createCouple, joinCouple } from "@/lib/actions/couples";
import { completeOnboarding, updateCriteria } from "@/lib/actions/criteria";
import { updateProfile } from "@/lib/actions/profile";
import { StepWelcome } from "./StepWelcome";
import { StepBudget, budgetVerdict } from "./StepBudget";
import { StepTypes } from "./StepTypes";
import { StepPins } from "./StepPins";
import { StepInvite } from "./StepInvite";
import type { PropertyType, WizardCouple, WizardCriteria, WizardPin } from "./types";

const TOTAL_STEPS = 5;

const STEP_TITLES = [
  "welcome",
  "the budget",
  "the dealbreakers",
  "points of interest",
  "invite your partner",
];

type Props = {
  userId: string;
  email: string;
  displayName: string | null;
  couple: WizardCouple | null;
  criteria: WizardCriteria | null;
  pins: WizardPin[];
  mapboxToken: string;
};

export function SetupWizard({ userId, email, displayName, couple, criteria, pins, mapboxToken }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [step, setStep] = useState(0);

  // Step 1
  const [name, setName] = useState(displayName ?? "");
  const [joinCode, setJoinCode] = useState("");

  // Step 2
  const [minRent, setMinRent] = useState(criteria?.min_rent_pcm ?? 1200);
  const [maxRent, setMaxRent] = useState(criteria?.max_rent_pcm ?? 2600);
  const [minBeds, setMinBeds] = useState(criteria?.min_bedrooms ?? 1);
  const [maxBeds, setMaxBeds] = useState(criteria?.max_bedrooms ?? 2);

  // Step 3
  const [types, setTypes] = useState<PropertyType[]>(
    (criteria?.property_types as PropertyType[] | undefined)?.length
      ? (criteria!.property_types as PropertyType[])
      : ["flat"],
  );
  const [dealbreakers, setDealbreakers] = useState<string[]>(
    Array.isArray((criteria?.extras as { dealbreakers?: string[] } | undefined)?.dealbreakers)
      ? ((criteria!.extras as { dealbreakers: string[] }).dealbreakers)
      : [],
  );

  const mood =
    step === 1
      ? budgetVerdict(maxRent, minBeds).mood
      : step === 3
        ? "tired"
        : step === 4
          ? "match"
          : "neutral";

  function next() {
    setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  }

  // Each step persists on Next. No giant final save: if they bail at step 3,
  // steps 1 and 2 are already in the database.
  function handleNext() {
    if (pending) return;

    if (step === 0) {
      if (!name.trim()) {
        toast.error("We need something to call you. 'Flat Person' is taken.");
        return;
      }
      start(async () => {
        const prof = await updateProfile({ displayName: name.trim() });
        if (!prof.ok) {
          toast.error(prof.error);
          return;
        }
        if (!couple) {
          // No couple yet: join by code if they have one, otherwise create
          // one silently. The invite step at the end hands out the code.
          if (joinCode.trim()) {
            const res = await joinCouple(joinCode.trim());
            if (!res.ok) {
              toast.error(res.error);
              return;
            }
            toast.success("Joined. Your partner will be thrilled. Probably.");
          } else {
            const res = await createCouple(new FormData());
            if (!res.ok) {
              toast.error(res.error);
              return;
            }
          }
          router.refresh();
        }
        next();
      });
      return;
    }

    if (step === 1) {
      start(async () => {
        const res = await updateCriteria({
          minRentPcm: minRent,
          maxRentPcm: maxRent,
          minBedrooms: minBeds,
          maxBedrooms: maxBeds,
        });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        next();
      });
      return;
    }

    if (step === 2) {
      if (types.length === 0) {
        toast.error("Pick at least one. Even 'studio'. Especially 'studio'.");
        return;
      }
      start(async () => {
        const res = await updateCriteria({ propertyTypes: types, dealbreakers });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        next();
      });
      return;
    }

    // Step 3 (pins): the map persists each pin itself, nothing to save here.
    next();
  }

  function handleFinish() {
    if (pending) return;
    start(async () => {
      const res = await completeOnboarding();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Setup complete. Go find a flat.");
      router.push("/desk/deck");
    });
  }

  const isLast = step === TOTAL_STEPS - 1;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[12px] text-warm-amber/80">C:\&gt; SETUP.EXE /first-run</div>
          <h1 className="font-display text-[24px] md:text-[30px] font-bold text-cream leading-tight mt-1">
            {STEP_TITLES[step]}
          </h1>
        </div>
        <Mascot mood={mood} size={56} />
      </div>

      <Window
        icon="💾"
        title="SETUP.EXE: FlatWhiteHunt First-Run Configuration"
        status={`takes about 90 seconds · faster than one Rightmove tab`}
      >
        <WizardProgress step={step} />

        <form
          className="mt-4"
          onSubmit={(e) => {
            // Enter advances. On the last step, Enter finishes.
            e.preventDefault();
            if (isLast) handleFinish();
            else handleNext();
          }}
        >
          {step === 0 && (
            <StepWelcome
              email={email}
              name={name}
              onName={setName}
              hasCouple={!!couple}
              joinCode={joinCode}
              onJoinCode={setJoinCode}
            />
          )}
          {step === 1 && (
            <StepBudget
              minRent={minRent}
              maxRent={maxRent}
              minBeds={minBeds}
              maxBeds={maxBeds}
              onMinRent={setMinRent}
              onMaxRent={setMaxRent}
              onMinBeds={setMinBeds}
              onMaxBeds={setMaxBeds}
            />
          )}
          {step === 2 && (
            <StepTypes
              types={types}
              onTypes={setTypes}
              dealbreakers={dealbreakers}
              onDealbreakers={setDealbreakers}
            />
          )}
          {step === 3 && (
            <StepPins
              pins={pins}
              coupleId={couple?.id ?? ""}
              userId={userId}
              mapboxToken={mapboxToken}
            />
          )}
          {step === 4 && <StepInvite couple={couple} />}

          <div className="mt-6 flex items-center justify-between gap-3 border-t-2 border-border-dark/40 pt-4">
            <Button
              type="button"
              variant="default"
              disabled={step === 0 || pending}
              onClick={() => setStep((s) => Math.max(s - 1, 0))}
            >
              &lt; Back
            </Button>
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink/60">
              Step {step + 1} of {TOTAL_STEPS}
            </span>
            {isLast ? (
              <Button type="submit" variant="amber" disabled={pending}>
                {pending ? "→ saving…" : "Finish setup → open the deck"}
              </Button>
            ) : (
              <Button type="submit" variant="amber" disabled={pending}>
                {pending ? "→ saving…" : "Next >"}
              </Button>
            )}
          </div>
        </form>
      </Window>
    </div>
  );
}

/** Retro segmented progress bar: chunky filled blocks, like a 1993 installer. */
function WizardProgress({ step }: { step: number }) {
  const blocks = "▓".repeat(step + 1) + "░".repeat(TOTAL_STEPS - step - 1);
  return (
    <div className="space-y-1.5">
      <div className="chrome-bevel-inset flex gap-1 border-2 bg-cream p-1">
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <div
            key={i}
            className={
              i <= step ? "h-4 flex-1 bg-warm-amber" : "h-4 flex-1 bg-warm-grey"
            }
          />
        ))}
      </div>
      <div className="flex justify-between font-mono text-[11px] text-ink/60">
        <span>{blocks}</span>
        <span>{Math.round(((step + 1) / TOTAL_STEPS) * 100)}% configured</span>
      </div>
    </div>
  );
}
