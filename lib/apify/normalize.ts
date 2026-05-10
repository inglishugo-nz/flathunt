import type { Database } from "@/lib/supabase/database.types";
import { dedupKey, normalisePostcode } from "./dedup";

type Listing = Database["public"]["Tables"]["listings"]["Insert"];
type ListingSource = Database["public"]["Tables"]["listing_sources"]["Insert"];

export type Source = "rightmove" | "zoopla" | "openrent" | "manual";

export type NormalisedListing = {
  listing: Listing;
  sources: ListingSource[];
};

/**
 * Best-effort number coercion — Apify actors return strings, numbers,
 * or weird formatted strings like "£2,400 pcm" depending on the actor.
 */
function num(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const cleaned = v.replace(/[^0-9.]/g, "");
    if (!cleaned) return null;
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function str(v: unknown): string | null {
  if (typeof v === "string" && v.trim().length) return v.trim();
  return null;
}

function arrayOfStrings(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => (typeof x === "string" ? x : null)).filter((x): x is string => !!x);
}

function priceMonthly(price: number, period: string | null): number {
  if (!period) return Math.round(price);
  const p = period.toLowerCase();
  if (p.includes("week") || p === "pw") return Math.round((price * 52) / 12);
  if (p.includes("year") || p.includes("annum") || p === "pa") return Math.round(price / 12);
  return Math.round(price);
}

/**
 * Rightmove actor output is the most common Apify shape. Field names vary;
 * we look at the most likely keys and fall back gracefully.
 */
export function fromRightmove(item: Record<string, unknown>): NormalisedListing | null {
  const id = str(item.id) ?? str(item.propertyId) ?? str(item.url);
  if (!id) return null;
  const url = str(item.url) ?? `https://www.rightmove.co.uk/properties/${id}`;
  const priceRaw = num(item.price ?? item.priceAmount);
  const period = str(item.priceFrequency ?? item.frequency);
  if (!priceRaw) return null;
  const price = priceMonthly(priceRaw, period);
  const addr = str(item.displayAddress) ?? str(item.address);
  const postcode = normalisePostcode(str(item.postcode) ?? null);
  const beds = num(item.bedrooms) ?? null;
  const baths = num(item.bathrooms) ?? null;
  const lat = num((item.location as Record<string, unknown> | undefined)?.latitude ?? item.latitude);
  const lng = num((item.location as Record<string, unknown> | undefined)?.longitude ?? item.longitude);
  const photos = arrayOfStrings(item.images ?? item.photos);
  const title = str(item.summary) ?? str(item.title);
  const desc = str(item.description);
  const agent = str((item.agent as Record<string, unknown> | undefined)?.name) ?? str(item.branchName);
  const dk = dedupKey({ postcode, bedrooms: beds, price_pcm: price, address: addr });

  return {
    listing: {
      dedup_key: dk,
      title,
      description: desc,
      price_pcm: price,
      bedrooms: beds,
      bathrooms: baths,
      property_type: str(item.propertySubType ?? item.propertyType),
      address: addr,
      postcode,
      lat,
      lng,
      photos,
      floorplan_url: str(item.floorplanUrl) ?? null,
      agent_name: agent,
      status: "live",
      raw: item as Record<string, unknown>,
    },
    sources: [{ listing_id: "", source: "rightmove", source_id: id, source_url: url }],
  };
}

export function fromZoopla(item: Record<string, unknown>): NormalisedListing | null {
  const id = str(item.id) ?? str(item.listingId) ?? str(item.url);
  if (!id) return null;
  const url = str(item.url) ?? `https://www.zoopla.co.uk/to-rent/details/${id}/`;
  const priceRaw = num(item.price ?? item.priceMonthly);
  const period = str(item.priceFrequency ?? item.rentFrequency);
  if (!priceRaw) return null;
  const price = priceMonthly(priceRaw, period);
  const addr = str(item.displayAddress) ?? str(item.address);
  const postcode = normalisePostcode(str(item.postcode));
  const beds = num(item.bedrooms);
  const baths = num(item.bathrooms);
  const lat = num((item.location as Record<string, unknown> | undefined)?.latitude ?? item.latitude);
  const lng = num((item.location as Record<string, unknown> | undefined)?.longitude ?? item.longitude);
  const photos = arrayOfStrings(item.images ?? item.photos);
  const dk = dedupKey({ postcode, bedrooms: beds, price_pcm: price, address: addr });

  return {
    listing: {
      dedup_key: dk,
      title: str(item.title) ?? str(item.summary),
      description: str(item.description),
      price_pcm: price,
      bedrooms: beds,
      bathrooms: baths,
      property_type: str(item.propertyType),
      address: addr,
      postcode,
      lat,
      lng,
      photos,
      floorplan_url: null,
      agent_name: str((item.agent as Record<string, unknown> | undefined)?.name),
      status: "live",
      raw: item as Record<string, unknown>,
    },
    sources: [{ listing_id: "", source: "zoopla", source_id: id, source_url: url }],
  };
}

export function fromOpenRent(item: Record<string, unknown>): NormalisedListing | null {
  const id = str(item.id) ?? str(item.url);
  if (!id) return null;
  const url = str(item.url) ?? `https://www.openrent.com/properties-to-rent/${id}`;
  const priceRaw = num(item.price ?? item.priceMonthly);
  const period = str(item.priceFrequency);
  if (!priceRaw) return null;
  const price = priceMonthly(priceRaw, period);
  const addr = str(item.title) ?? str(item.address);
  const postcode = normalisePostcode(str(item.postcode));
  const beds = num(item.bedrooms);
  const baths = num(item.bathrooms);
  const lat = num(item.latitude);
  const lng = num(item.longitude);
  const photos = arrayOfStrings(item.photos ?? item.images);
  const dk = dedupKey({ postcode, bedrooms: beds, price_pcm: price, address: addr });

  return {
    listing: {
      dedup_key: dk,
      title: addr,
      description: str(item.description),
      price_pcm: price,
      bedrooms: beds,
      bathrooms: baths,
      property_type: str(item.propertyType),
      address: addr,
      postcode,
      lat,
      lng,
      photos,
      floorplan_url: null,
      agent_name: "OpenRent (no agent)",
      status: "live",
      raw: item as Record<string, unknown>,
    },
    sources: [{ listing_id: "", source: "openrent", source_id: id, source_url: url }],
  };
}

export function detectSourceFromUrl(url: string): Source | null {
  const lower = url.toLowerCase();
  if (lower.includes("rightmove.co.uk")) return "rightmove";
  if (lower.includes("zoopla.co.uk")) return "zoopla";
  if (lower.includes("openrent.co.uk")) return "openrent";
  return null;
}
