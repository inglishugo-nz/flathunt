/**
 * Daily scrape fan-out. Triggered by Vercel Cron (see vercel.json).
 *
 * For each source we fire ONE Apify actor run with `async: true` covering
 * the union bounding box of every couple's pins. When Apify is done, it
 * pings /api/apify/webhook with the dataset id, which normalises + upserts
 * into the listings table.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { runActor } from "@/lib/apify/client";

export const dynamic = "force-dynamic";

const SOURCES = [
  { source: "rightmove", actorEnv: "APIFY_RIGHTMOVE_ACTOR", default: "epctex/rightmove-scraper" },
  { source: "zoopla", actorEnv: "APIFY_ZOOPLA_ACTOR", default: "azzouzana/zoopla-co-uk-scraper" },
  { source: "openrent", actorEnv: "APIFY_OPENRENT_ACTOR", default: "" },
] as const;

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("forbidden", { status: 401 });
  }

  const supabase = createAdminClient();
  const { data: pins } = await supabase
    .from("pins")
    .select("lat, lng")
    .is("deleted_at", null);
  const bbox = bboxFromPoints(pins ?? []);

  const results: Array<{ source: string; runId?: string; error?: string }> = [];

  for (const s of SOURCES) {
    const actorId = process.env[s.actorEnv] ?? s.default;
    if (!actorId) {
      results.push({ source: s.source, error: "no actor id configured" });
      continue;
    }
    try {
      const { runId, status } = await runActor({
        actorId,
        input: {
          // Most rental scrapers accept either bounding-box or area name.
          // Adjust per-actor schema after you pick it.
          location: "London",
          boundingBox: bbox,
          maxItems: 500,
          callbackUrls: [
            `${process.env.NEXT_PUBLIC_SITE_URL}/api/apify/webhook?source=${s.source}`,
          ],
        },
        waitSeconds: 0,
      });
      await supabase.from("scrape_runs").insert({
        source: s.source,
        apify_run_id: runId,
        status: status === "RUNNING" || status === "READY" ? "running" : "queued",
        area_label: "London",
      });
      results.push({ source: s.source, runId });
    } catch (e) {
      results.push({ source: s.source, error: e instanceof Error ? e.message : String(e) });
    }
  }

  return NextResponse.json({ ok: true, results, bbox });
}

type BBox = { minLat: number; minLng: number; maxLat: number; maxLng: number } | null;

function bboxFromPoints(points: Array<{ lat: number; lng: number }>): BBox {
  if (!points.length) return null;
  let minLat = Infinity,
    minLng = Infinity,
    maxLat = -Infinity,
    maxLng = -Infinity;
  for (const p of points) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lng < minLng) minLng = p.lng;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lng > maxLng) maxLng = p.lng;
  }
  // Pad ~3 km
  const pad = 0.03;
  return { minLat: minLat - pad, minLng: minLng - pad, maxLat: maxLat + pad, maxLng: maxLng + pad };
}
