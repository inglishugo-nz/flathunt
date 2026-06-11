/**
 * Minimal RFC 5545 (iCalendar) VEVENT builder. Zero dependencies.
 *
 * Runs on both server and client (the ViewingPanel builds the .ics in the
 * browser and downloads it as a blob). Times are written as floating local
 * time on purpose: a viewing booked for 18:30 should sit at 18:30 on the
 * wall clock regardless of which calendar app opens the file.
 */

export type ViewingIcsInput = {
  title: string;
  address: string;
  /** Date object or anything `new Date()` accepts (e.g. datetime-local value). */
  startsAt: Date | string;
  durationMins: number;
  notes?: string;
};

/** Escape TEXT values per RFC 5545 section 3.3.11. */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** Floating local time: YYYYMMDDTHHMMSS (no Z, no TZID). */
function formatLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  );
}

/** UTC timestamp for DTSTAMP: YYYYMMDDTHHMMSSZ. */
function formatUtc(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

/**
 * Fold content lines at 74 octets (RFC 5545 section 3.1 says max 75; we
 * leave headroom) with CRLF + single space continuation. Folding on
 * character boundaries is fine for our ASCII-heavy content.
 */
function foldLine(line: string): string {
  if (line.length <= 74) return line;
  const parts: string[] = [];
  let rest = line;
  parts.push(rest.slice(0, 74));
  rest = rest.slice(74);
  while (rest.length > 0) {
    parts.push(" " + rest.slice(0, 73));
    rest = rest.slice(73);
  }
  return parts.join("\r\n");
}

function makeUid(): string {
  const rand =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${rand}@flatwhitehunt`;
}

export function buildViewingIcs({ title, address, startsAt, durationMins, notes }: ViewingIcsInput): string {
  const start = startsAt instanceof Date ? startsAt : new Date(startsAt);
  if (Number.isNaN(start.getTime())) {
    throw new Error("buildViewingIcs: startsAt is not a valid date");
  }
  const mins = Math.max(5, Math.round(durationMins));
  const end = new Date(start.getTime() + mins * 60_000);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FlatWhiteHunt//Viewing Concierge//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${makeUid()}`,
    `DTSTAMP:${formatUtc(new Date())}`,
    `DTSTART:${formatLocal(start)}`,
    `DTEND:${formatLocal(end)}`,
    `SUMMARY:${escapeText(title)}`,
    `LOCATION:${escapeText(address)}`,
    ...(notes ? [`DESCRIPTION:${escapeText(notes)}`] : []),
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Flat viewing in 1 hour. Check ceilings for damp.",
    "TRIGGER:-PT1H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.map(foldLine).join("\r\n") + "\r\n";
}
