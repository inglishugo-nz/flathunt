/**
 * TravelTime API — transit-aware isochrones + travel-time matrix.
 * https://docs.traveltime.com/api/reference/time-map
 *
 * Why this and not Mapbox isochrones: London is 70%+ public transport.
 * Mapbox driving isochrones are useless here. TravelTime's `public_transport`
 * mode includes tube + bus + walk, and the API is honest about it.
 */

const BASE = "https://api.traveltime.com/v4";

type IsoMode = "transit" | "walk" | "cycle" | "driving";

const modeMap: Record<IsoMode, string> = {
  transit: "public_transport",
  walk: "walking",
  cycle: "cycling",
  driving: "driving",
};

function authHeaders() {
  const id = process.env.TRAVELTIME_APP_ID;
  const key = process.env.TRAVELTIME_API_KEY;
  if (!id || !key) {
    throw new Error("TRAVELTIME_APP_ID / TRAVELTIME_API_KEY missing — see .env.example");
  }
  return {
    "X-Application-Id": id,
    "X-Api-Key": key,
    "Content-Type": "application/json",
  } as const;
}

export type IsochronePolygon = { coordinates: Array<{ lat: number; lng: number }> };

/**
 * Get the polygon of "everywhere reachable in N minutes". Uses
 * `arrival_searches` with a fixed reference time (next Monday 09:00 local)
 * so commute times match a real working day, not a Sunday afternoon.
 */
export async function getIsochrone(opts: {
  lat: number;
  lng: number;
  mode: IsoMode;
  maxMinutes: number;
}): Promise<IsochronePolygon[]> {
  const arrivalTime = nextMondayMorningISO();
  const body = {
    arrival_searches: [
      {
        id: "iso",
        coords: { lat: opts.lat, lng: opts.lng },
        transportation: { type: modeMap[opts.mode] },
        arrival_time: arrivalTime,
        travel_time: opts.maxMinutes * 60,
        level_of_detail: { scale_type: "simple", level: "medium" },
      },
    ],
  };

  const res = await fetch(`${BASE}/time-map`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(body),
    next: { revalidate: 60 * 60 * 24 }, // isochrones don't move
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`TravelTime ${res.status}: ${text}`);
  }
  const json: { results: Array<{ shapes: IsochronePolygon[] }> } = await res.json();
  return json.results[0]?.shapes ?? [];
}

/**
 * For a pin at (lat,lng), how long does it take to reach each listing?
 * Uses time-filter for batch matrix calls — up to 2000 destinations per request.
 */
export async function timeFilterFromPin(opts: {
  pin: { lat: number; lng: number; mode: IsoMode; maxMinutes: number };
  destinations: Array<{ id: string; lat: number; lng: number }>;
}): Promise<Array<{ id: string; minutes: number | null }>> {
  if (opts.destinations.length === 0) return [];
  const arrivalTime = nextMondayMorningISO();
  const body = {
    locations: [
      { id: "pin", coords: { lat: opts.pin.lat, lng: opts.pin.lng } },
      ...opts.destinations.map((d) => ({ id: d.id, coords: { lat: d.lat, lng: d.lng } })),
    ],
    arrival_searches: [
      {
        id: "from-pin",
        arrival_location_id: "pin",
        departure_location_ids: opts.destinations.map((d) => d.id),
        transportation: { type: modeMap[opts.pin.mode] },
        arrival_time: arrivalTime,
        travel_time: opts.pin.maxMinutes * 60,
        properties: ["travel_time"],
      },
    ],
  };
  const res = await fetch(`${BASE}/time-filter`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`TravelTime ${res.status}: ${text}`);
  }
  const json: {
    results: Array<{ locations: Array<{ id: string; properties: Array<{ travel_time: number }> }> }>;
  } = await res.json();
  const found = new Map(
    (json.results[0]?.locations ?? []).map((loc) => [loc.id, Math.round(loc.properties[0].travel_time / 60)]),
  );
  return opts.destinations.map((d) => ({ id: d.id, minutes: found.get(d.id) ?? null }));
}

function nextMondayMorningISO() {
  const d = new Date();
  const day = d.getUTCDay();
  const offset = (8 - day) % 7 || 7; // next Monday
  d.setUTCDate(d.getUTCDate() + offset);
  d.setUTCHours(8, 0, 0, 0); // 09:00 London (BST/GMT — close enough)
  return d.toISOString();
}

/**
 * Convert a TravelTime polygon (array of {lat,lng}) into GeoJSON Polygon
 * coords for Mapbox.
 */
export function polygonsToGeoJSON(polys: IsochronePolygon[]): GeoJSON.Polygon {
  return {
    type: "Polygon",
    coordinates: polys.map((p) => p.coordinates.map((c) => [c.lng, c.lat])),
  };
}
