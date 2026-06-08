"use client";

import { useEffect } from "react";
import { toast } from "sonner";

const SEQUENCE = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight",
  "b", "a",
];

/**
 * Easter egg. Real work it does: triggers a developer-friendly toast
 * confirming the secret. Real fun it does: it's a pigeon hatchling appearing.
 */
export function KonamiCode() {
  useEffect(() => {
    let buffer: string[] = [];
    function onKey(e: KeyboardEvent) {
      buffer.push(e.key);
      if (buffer.length > SEQUENCE.length) buffer = buffer.slice(-SEQUENCE.length);
      const matches = buffer.length === SEQUENCE.length && buffer.every((k, i) => k.toLowerCase() === SEQUENCE[i].toLowerCase());
      if (matches) {
        buffer = [];
        toast.success("🐦 Pidgey hatched.", { description: "You found the easter egg. Tell no one." });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
