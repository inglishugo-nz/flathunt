/**
 * Viewing enquiry email builder.
 *
 * Pure functions, no IO. The server action in `lib/actions/concierge.ts`
 * fetches the data and calls these; the ViewingPanel renders the result.
 * Written to read like a competent human renter, not a robot. Agents get
 * hundreds of one-line "is this still available" emails a day; the ones
 * that get replies are specific, ready-to-move, and easy to say yes to.
 */

export type EnquiryListing = {
  address: string | null;
  postcode: string | null;
  price_pcm: number;
  bedrooms: number | null;
  property_type: string | null;
  agent_name: string | null;
  sources: { source: string; source_url: string }[] | null;
};

export type EnquiryCouple = {
  name: string | null;
};

export type EnquiryProfile = {
  display_name: string | null;
  email: string | null;
};

export type EnquiryCriteria = {
  min_bedrooms: number;
  max_rent_pcm: number;
} | null;

export type EnquiryEmail = {
  subject: string;
  body: string;
};

const SOURCE_LABELS: Record<string, string> = {
  rightmove: "Rightmove",
  zoopla: "Zoopla",
  openrent: "OpenRent",
  manual: "your listing",
};

function listingLabel(listing: EnquiryListing): string {
  const addr = listing.address?.trim();
  if (addr) {
    const pc = listing.postcode?.trim();
    // Don't repeat the postcode if the address already ends with it.
    if (pc && !addr.toLowerCase().includes(pc.toLowerCase())) return `${addr}, ${pc}`;
    return addr;
  }
  return listing.postcode?.trim() ?? "the property";
}

function firstSource(listing: EnquiryListing): { label: string; url: string } | null {
  const s = listing.sources?.[0];
  if (!s) return null;
  return { label: SOURCE_LABELS[s.source] ?? s.source, url: s.source_url };
}

function senderNames(profiles: EnquiryProfile[]): { first: string; both: string } {
  const names = profiles
    .map((p) => p.display_name?.trim() || p.email?.split("@")[0] || "")
    .filter(Boolean);
  if (names.length === 0) return { first: "us", both: "us" };
  if (names.length === 1) return { first: names[0], both: names[0] };
  return { first: names[0], both: `${names[0]} and ${names[1]}` };
}

function formatGbp(n: number): string {
  return `£${n.toLocaleString("en-GB")}`;
}

/**
 * The opening enquiry. Polite, specific, move-in ready, and asks three
 * concrete questions an agent can answer in one reply.
 */
export function buildEnquiryEmail(
  listing: EnquiryListing,
  couple: EnquiryCouple,
  profiles: EnquiryProfile[],
  criteria: EnquiryCriteria,
): EnquiryEmail {
  const label = listingLabel(listing);
  const source = firstSource(listing);
  const names = senderNames(profiles);
  const greeting = listing.agent_name?.trim() ? `Hi ${listing.agent_name.trim()},` : "Hi there,";

  const seenOn = source
    ? `, which we saw listed at ${formatGbp(listing.price_pcm)} pcm on ${source.label} (${source.url})`
    : ` listed at ${formatGbp(listing.price_pcm)} pcm`;

  const bedrooms =
    listing.bedrooms != null
      ? ` The ${listing.bedrooms}-bed${listing.property_type ? ` ${listing.property_type}` : ""} layout is exactly what we're after.`
      : "";

  const withinBudget =
    criteria && listing.price_pcm <= criteria.max_rent_pcm
      ? " The asking rent is comfortably within our budget."
      : "";

  const body = [
    greeting,
    "",
    `We'd like to book a viewing of ${label}${seenOn}.`,
    "",
    `Quick intro: we're a couple (${names.both}) looking for our next home together.${bedrooms} We're ready to move: deposit set aside, references available on request, and we can be flexible on the start date to fit the landlord.${withinBudget}`,
    "",
    "Three quick questions:",
    "",
    "1. What viewing slots do you have this week or next? We can do evenings and weekends, often at short notice.",
    "2. What is the exact date the property is available from?",
    "3. Are any bills included in the rent, and which council tax band is it?",
    "",
    "Happy to provide anything else you need to move quickly. Best way to reach us is a reply to this email.",
    "",
    "Thanks very much,",
    names.both,
    couple.name?.trim() ? `(${couple.name.trim()})` : "",
  ]
    .filter((line, i, arr) => !(line === "" && arr[i - 1] === ""))
    .join("\n")
    .trimEnd();

  return {
    subject: `Viewing request: ${label}`,
    body,
  };
}

/**
 * The 3-day no-reply chase. Short, polite, gives the agent an easy out
 * (if it's gone, say so) and re-states readiness. Send as a reply on the
 * same thread so the original sits underneath.
 */
export function buildFollowUp(
  listing: EnquiryListing,
  couple: EnquiryCouple,
  profiles: EnquiryProfile[],
): EnquiryEmail {
  const label = listingLabel(listing);
  const source = firstSource(listing);
  const names = senderNames(profiles);
  const greeting = listing.agent_name?.trim() ? `Hi ${listing.agent_name.trim()},` : "Hi there,";

  const body = [
    greeting,
    "",
    `Just following up on my email from a few days ago about viewing ${label}${source ? ` (the ${source.label} listing)` : ""}.`,
    "",
    "We're still very keen and can view any day this week, including evenings or the weekend. If it's already been let, no problem at all, a one-line reply saves us both time.",
    "",
    "Thanks,",
    names.both,
    couple.name?.trim() ? `(${couple.name.trim()})` : "",
  ]
    .filter((line, i, arr) => !(line === "" && arr[i - 1] === ""))
    .join("\n")
    .trimEnd();

  return {
    subject: `Re: Viewing request: ${label}`,
    body,
  };
}
