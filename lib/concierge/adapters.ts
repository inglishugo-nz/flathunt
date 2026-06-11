/**
 * Concierge adapter seam.
 *
 * The vision: the concierge handles all the booking and faffing to get
 * viewings secured. Today only the `manualAdapter` ships (zero external
 * keys: it hands the user a mailto: link and an .ics blob and gets out of
 * the way). The interface below is the contract any automated adapter
 * must satisfy, so wiring in Gmail / Google Calendar / Twilio later is a
 * matter of implementing one object, not refactoring the app.
 */

import { buildViewingIcs, type ViewingIcsInput } from "./ics";

export type EmailDraft = {
  to?: string;
  subject: string;
  body: string;
};

export type SendEmailResult =
  | { ok: true; mode: "sent"; messageId: string }
  | { ok: true; mode: "manual"; mailtoUrl: string }
  | { ok: false; error: string };

export type CalendarEventResult =
  | { ok: true; mode: "created"; eventId: string; htmlLink?: string }
  | { ok: true; mode: "manual"; icsContent: string; suggestedFilename: string }
  | { ok: false; error: string };

export type SendSmsResult =
  | { ok: true; mode: "sent"; sid: string }
  | { ok: false; error: string };

/**
 * Every capability is optional. Callers must feature-detect:
 *
 *   if (adapter.sendEmail) await adapter.sendEmail(draft);
 *   else // fall back to showing the draft for manual sending
 */
export type ConciergeAdapter = {
  /** Human-readable name, surfaced in the UI ("via Gmail", "manual"). */
  name: string;
  sendEmail?: (draft: EmailDraft) => Promise<SendEmailResult>;
  createCalendarEvent?: (event: ViewingIcsInput) => Promise<CalendarEventResult>;
  sendSms?: (to: string, body: string) => Promise<SendSmsResult>;
};

/** Encode a mailto: URL. Subject and body are percent-encoded; newlines survive as %0A. */
export function buildMailtoUrl(draft: EmailDraft): string {
  const params = new URLSearchParams();
  params.set("subject", draft.subject);
  params.set("body", draft.body);
  // URLSearchParams encodes spaces as "+", which mail clients don't decode.
  const query = params.toString().replace(/\+/g, "%20");
  return `mailto:${encodeURIComponent(draft.to ?? "")}?${query}`;
}

/**
 * The default, key-free adapter. Nothing leaves the user's machine: email
 * becomes a mailto: link the user clicks, calendar becomes an .ics file the
 * user imports. Honest about its limits, useful on day one.
 */
export const manualAdapter: ConciergeAdapter = {
  name: "manual",
  async sendEmail(draft) {
    return { ok: true, mode: "manual", mailtoUrl: buildMailtoUrl(draft) };
  },
  async createCalendarEvent(event) {
    return {
      ok: true,
      mode: "manual",
      icsContent: buildViewingIcs(event),
      suggestedFilename: "flat-viewing.ics",
    };
  },
  // sendSms intentionally absent: there is no manual fallback that makes sense.
};

/*
 * ============================================================================
 * FUTURE ADAPTERS (interfaces only; no fake implementations)
 * ============================================================================
 *
 * GmailAdapter
 * ------------
 * TODO: implement against the Gmail API (`gmail.users.messages.send`).
 *   - OAuth 2.0 scopes required:
 *       https://www.googleapis.com/auth/gmail.send        (send only, preferred)
 *     or, if reading agent replies for the 3-day follow-up automation:
 *       https://www.googleapis.com/auth/gmail.readonly
 *   - Flow: store the user's refresh token server-side (Supabase table,
 *     RLS-locked to the user), exchange for an access token per request,
 *     build an RFC 2822 message, base64url-encode, POST to
 *     /gmail/v1/users/me/messages/send.
 *   - Returns: { ok: true, mode: "sent", messageId } with the Gmail message id.
 *
 * GoogleCalendarAdapter
 * ---------------------
 * TODO: implement against the Calendar API (`events.insert`).
 *   - OAuth 2.0 scope required:
 *       https://www.googleapis.com/auth/calendar.events   (read/write events)
 *   - Flow: POST to /calendar/v3/calendars/primary/events with start/end as
 *     timed events in the user's timezone, attach the partner as an attendee
 *     so both halves of the couple get the invite.
 *   - Returns: { ok: true, mode: "created", eventId, htmlLink }.
 *
 * TwilioSmsAdapter
 * ----------------
 * TODO: implement against Twilio Programmable Messaging.
 *   - Credentials: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER
 *     (server-side env vars, never NEXT_PUBLIC_*).
 *   - Use case: "your viewing is in 1 hour" nudges to both partners.
 *   - Returns: { ok: true, mode: "sent", sid }.
 *
 * Wiring: once an adapter exists, `getAdapter()` below is the single place
 * to swap it in (feature-flag per user or per env).
 * ============================================================================
 */

/** Resolve the active adapter. Manual until an automated adapter is wired in. */
export function getAdapter(): ConciergeAdapter {
  return manualAdapter;
}
