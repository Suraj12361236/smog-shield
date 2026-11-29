// Live air quality from Open-Meteo (free, no API key): geocoding, current values and hourly series.
import { TtlCache } from "./cache.js";
import { config } from "./config.js";
import { UpstreamError } from "./errors.js";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const POLLUTANT_VARS = "pm2_5,pm10,nitrogen_dioxide,carbon_monoxide";

const geoCache = new TtlCache({ ttlMs: config.geocodeTtlMs, max: config.geocodeCacheMax });
const airCache = new TtlCache({ ttlMs: config.airTtlMs, max: config.airCacheMax });
/** Empties the geocoding and air caches. Exported for tests. */
export const clearAirCaches = () => (geoCache.clear(), airCache.clear());

/** US AQI health category for an index value. */
export function category(aqi) {
  if (aqi == null) return "Unknown";
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for sensitive groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very unhealthy";
  return "Hazardous";
}

async function getJson(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(config.upstreamTimeoutMs) });
  if (!r.ok) throw new UpstreamError("Open-Meteo", r.status);
  return r.json();
}

const hourOf = (isoTime) => Number(isoTime.slice(11, 13));
const round1 = (v) => (v == null ? null : Math.round(v * 10) / 10);

/**
 * Cleanest and dirtiest short windows for going out: daytime hours only, over roughly the next day.
 * @param {string[]} times  ISO local times, one per hour
 * @param {(number | null)[]} pm  PM2.5 for each hour
 * @returns {{ best?: import("./types.js").AirWindow, worst?: import("./types.js").AirWindow }}
 */
export function findWindows(times, pm) {
  const { windowFirstHour, windowLastStartHour, windowLengthHours, windowCandidates } = config;
  const candidates = [];
  for (let i = 0; i < times.length - 1 && candidates.length < windowCandidates; i++) {
    const h = hourOf(times[i]);
    if (h < windowFirstHour || h > windowLastStartHour || pm[i] == null || pm[i + 1] == null) continue;
    candidates.push({
      day: times[i].slice(0, 10),
      start: times[i].slice(11, 16),
      end: `${String(h + windowLengthHours).padStart(2, "0")}:00`,
      avg: Math.round((pm[i] + pm[i + 1]) / 2),
    });
  }
  if (!candidates.length) return {};
  const sorted = [...candidates].sort((a, b) => a.avg - b.avg);
  return { best: sorted[0], worst: sorted[sorted.length - 1] };
}

async function geocode(city) {
  const key = city.toLowerCase();
  const hit = geoCache.get(key);
  if (hit) return hit;
  const found = await getJson(`${GEOCODING_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
  const p = found.results?.[0];
  if (!p) return null;
  return geoCache.set(key, { name: p.name, admin1: p.admin1, country: p.country, latitude: p.latitude, longitude: p.longitude });
}

/** Turns the raw Open-Meteo response into the Air shape the app uses. */
function toAir(place, a) {
  const current = a.current || {};
  const nowKey = (current.time || "").slice(0, 13);
  const from = Math.max(
    a.hourly.time.findIndex((t) => t.slice(0, 13) >= nowKey),
    0,
  );
  const times = a.hourly.time.slice(from);
  const pm25 = a.hourly.pm2_5.slice(from);
  const next = (name) => (a.hourly[name] || []).slice(from, from + config.hourlyLookahead).map(round1);
  const { best, worst } = findWindows(times, pm25);

  return {
    place: [place.name, place.admin1, place.country].filter(Boolean).join(", "),
    usAqi: current.us_aqi ?? null,
    category: category(current.us_aqi),
    pm25: current.pm2_5 ?? null,
    pm10: current.pm10 ?? null,
    no2: current.nitrogen_dioxide ?? null,
    co: current.carbon_monoxide ?? null, // µg/m³
    cleanestWindow: best || null,
    dirtiestWindow: worst || null,
    hourly: times.slice(0, config.hourlyLookahead).map((t, i) => ({
      day: t.slice(0, 10),
      t: t.slice(11, 16),
      pm: pm25[i] == null ? null : Math.round(pm25[i]),
    })),
    series: { pm25: next("pm2_5"), pm10: next("pm10"), no2: next("nitrogen_dioxide"), co: next("carbon_monoxide") },
    asOf: current.time || null,
    source: "Open-Meteo air quality (US AQI scale)",
  };
}

/**
 * Live air data for a place, or null when the place or data can't be found (callers then use the AQI band the person picked).
 * @param {string} city
 * @returns {Promise<import("./types.js").Air | null>}
 */
export async function getAir(city) {
  try {
    const place = await geocode(city);
    if (!place) return null;
    const key = `${place.latitude},${place.longitude}`;
    const cached = airCache.get(key);
    if (cached) return cached;
    const raw = await getJson(
      `${AIR_URL}?latitude=${place.latitude}&longitude=${place.longitude}&current=us_aqi,${POLLUTANT_VARS}&hourly=${POLLUTANT_VARS}&forecast_days=2&timezone=auto`,
    );
    return airCache.set(key, toAir(place, raw));
  } catch {
    return null;
  }
}
