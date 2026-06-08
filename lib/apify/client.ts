/**
 * Thin Apify REST wrapper. We use it for two things:
 *  - "single-shot" runs (manual URL import in phase 3)
 *  - cron-fanned scheduled runs (via Vercel Cron: see vercel.json + app/api/cron/scrape)
 *
 * https://docs.apify.com/api/v2
 */

const BASE = "https://api.apify.com/v2";

function token() {
  const t = process.env.APIFY_TOKEN;
  if (!t) throw new Error("APIFY_TOKEN missing — see .env.example");
  return t;
}

export type RunStatus = "READY" | "RUNNING" | "SUCCEEDED" | "FAILED" | "TIMING-OUT" | "TIMED-OUT" | "ABORTING" | "ABORTED";

export async function runActor<T extends Record<string, unknown>>(opts: {
  actorId: string;
  input: T;
  waitSeconds?: number;
}): Promise<{ runId: string; defaultDatasetId: string; status: RunStatus }> {
  const wait = opts.waitSeconds ?? 0;
  const url = `${BASE}/acts/${encodeURIComponent(opts.actorId)}/runs?token=${token()}${wait ? `&waitForFinish=${wait}` : ""}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(opts.input),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Apify start ${res.status}: ${body}`);
  }
  const json: { data: { id: string; defaultDatasetId: string; status: RunStatus } } = await res.json();
  return { runId: json.data.id, defaultDatasetId: json.data.defaultDatasetId, status: json.data.status };
}

export async function getRun(runId: string) {
  const res = await fetch(`${BASE}/actor-runs/${runId}?token=${token()}`);
  if (!res.ok) throw new Error(`Apify getRun ${res.status}`);
  const json: { data: { id: string; status: RunStatus; defaultDatasetId: string; finishedAt: string | null } } =
    await res.json();
  return json.data;
}

export async function getDatasetItems<T = unknown>(datasetId: string, limit = 1000): Promise<T[]> {
  const res = await fetch(`${BASE}/datasets/${datasetId}/items?token=${token()}&limit=${limit}&clean=true`);
  if (!res.ok) throw new Error(`Apify dataset ${res.status}`);
  return (await res.json()) as T[];
}

/**
 * Convenience for the manual-import flow: fire a one-URL run and poll for results.
 * Most rental scrapers accept a `startUrls` shape — adjust if the chosen
 * actor uses different keys.
 */
export async function singleShotByUrl(actorId: string, url: string, timeoutSec = 90) {
  const start = await runActor({
    actorId,
    input: { startUrls: [{ url }], maxItems: 1 },
    waitSeconds: timeoutSec,
  });
  if (start.status !== "SUCCEEDED") {
    throw new Error(`Apify run ${start.runId} ended with status ${start.status}`);
  }
  return getDatasetItems(start.defaultDatasetId, 1);
}
