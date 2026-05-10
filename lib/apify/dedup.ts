/**
 * Cross-platform listing dedup. Same flat shows up on Rightmove + Zoopla +
 * OpenRent at slightly different prices (agent margin games). We collapse
 * them to one `listings` row with N `listing_sources` rows.
 *
 * dedup_key = postcode-normalised | bedrooms | price-rounded-to-£25 |
 *             first 60 chars of address (lowercased, alphanum only)
 */

export function dedupKey(input: {
  postcode?: string | null;
  bedrooms?: number | null;
  price_pcm: number;
  address?: string | null;
}): string {
  const pc = (input.postcode ?? "").toUpperCase().replace(/\s+/g, "");
  const beds = input.bedrooms ?? 0;
  const priceBucket = Math.round(input.price_pcm / 25) * 25;
  const addr = (input.address ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  return [pc, beds, priceBucket, addr].join("|");
}

export function normalisePostcode(raw?: string | null): string | null {
  if (!raw) return null;
  const m = raw
    .toUpperCase()
    .replace(/\s+/g, "")
    .match(/^([A-Z]{1,2}[0-9R][0-9A-Z]?)([0-9][A-Z]{2})$/);
  if (m) return `${m[1]} ${m[2]}`;
  return raw.toUpperCase().trim();
}

export function postcodeArea(raw?: string | null): string | null {
  const norm = normalisePostcode(raw);
  if (!norm) return null;
  return norm.split(" ")[0] ?? null;
}
