"use client";

/**
 * Key-optional PostHog provider.
 *
 * Does nothing at all unless the operator sets NEXT_PUBLIC_POSTHOG_KEY.
 * EU host by default (NEXT_PUBLIC_POSTHOG_HOST overrides). Session replay
 * is on; Do Not Track is respected via `respect_dnt`, and we also skip
 * init entirely when DNT is set so not even the loader runs.
 *
 * No `posthog-js/react` context, no Suspense gymnastics: pageviews are
 * captured manually on pathname change, which keeps this component
 * mountable straight into the root layout.
 */

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com";

function dntEnabled(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { msDoNotTrack?: string };
  const win = window as Window & { doNotTrack?: string };
  const dnt = nav.doNotTrack ?? win.doNotTrack ?? nav.msDoNotTrack;
  return dnt === "1" || dnt === "yes";
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const initialised = useRef(false);
  const pathname = usePathname();

  useEffect(() => {
    if (!KEY || initialised.current || dntEnabled()) return;
    posthog.init(KEY, {
      api_host: HOST,
      // Pageviews are captured manually below so client-side route changes count.
      capture_pageview: false,
      capture_pageleave: true,
      // Session replay on: the whole point is seeing where the swipe feels broken.
      disable_session_recording: false,
      session_recording: {
        maskAllInputs: true,
      },
      respect_dnt: true,
      persistence: "localStorage+cookie",
    });
    initialised.current = true;
  }, []);

  useEffect(() => {
    if (!initialised.current || !pathname) return;
    posthog.capture("$pageview", { $current_url: window.location.href });
  }, [pathname]);

  return <>{children}</>;
}
