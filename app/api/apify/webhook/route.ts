/**
 * Apify webhook target. When a scrape run completes, Apify POSTs here with
 * the run + dataset metadata. We fetch dataset items, normalise them, dedupe
 * cross-platform, and upsert into `listings` + `listing_sources`.
 *
 * Configure the webhook at https://console.apify.com/actors/<actor-id>/webhooks
 * Event: ACTOR.RUN.SUCCEEDED → POST <SITE_URL>/api/apify/webhook?source=<source>
 */
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDatasetItems } from "@/lib/apify/client";
import { fromOpenRent, fromRightmove, fromZoopla, type NormalisedListing } from "@/lib/apify/normalize";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type Body = {
  resource?: { id?: string; defaultDatasetId?: string };
  eventType?: string;
};

export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const source = url.searchParams.get("source") as "rightmove" | "zoopla" | "openrent" | null;
  if (!source) return NextResponse.json({ ok: false, error: "missing source" }, { status: 400 });

  const body = (await req.json().catch(() => ({}))) as Body;
  const datasetId = body.resource?.defaultDatasetId;
  const runId = body.resource?.id;
  if (!datasetId) return NextResponse.json({ ok: false, error: "no dataset id" }, { status: 400 });

  const supabase = createAdminClient();
  await supabase
    .from("scrape_runs")
    .update({ status: "running" })
    .eq("apify_run_id", runId ?? "")
    .select();

  let items: Record<string, unknown>[];
  try {
    items = (await getDatasetItems(datasetId, 1000)) as Record<string, unknown>[];
  } catch (e) {
    await supabase
      .from("scrape_runs")
      .update({ status: "failed", error: e instanceof Error ? e.message : String(e), finished_at: new Date().toISOString() })
      .eq("apify_run_id", runId ?? "");
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }

  const normaliser = source === "rightmove" ? fromRightmove : source === "zoopla" ? fromZoopla : fromOpenRent;
  const normalised: NormalisedListing[] = [];
  for (const item of items) {
    const n = normaliser(item);
    if (n) normalised.push(n);
  }

  let inserted = 0;
  for (const n of normalised) {
    const { data: existing } = await supabase
      .from("listings")
      .select("id")
      .eq("dedup_key", n.listing.dedup_key)
      .maybeSingle();
    let listingId: string | null = existing?.id ?? null;
    if (existing) {
      await supabase
        .from("listings")
        .update({ ...n.listing, last_seen_at: new Date().toISOString() })
        .eq("id", existing.id);
    } else {
      const { data: created } = await supabase
        .from("listings")
        .insert(n.listing)
        .select("id")
        .single();
      if (created) {
        listingId = created.id;
        inserted += 1;
      }
    }
    if (!listingId) continue;
    for (const src of n.sources) {
      await supabase
        .from("listing_sources")
        .upsert({ ...src, listing_id: listingId }, { onConflict: "listing_id,source,source_id" });
    }
  }

  await supabase
    .from("scrape_runs")
    .update({
      status: "succeeded",
      finished_at: new Date().toISOString(),
      items_seen: items.length,
      items_inserted: inserted,
    })
    .eq("apify_run_id", runId ?? "");

  return NextResponse.json({ ok: true, source, items_seen: items.length, items_inserted: inserted });
}
