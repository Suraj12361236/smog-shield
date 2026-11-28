// Live air quality from Open-Meteo (free, no API key): geocoding + current values + hourly series.
import { TtlCache } from "./cache.js";

const GEO = "https://geocoding-api.open-meteo.com/v1/search";
const AQ = "https://air-quality-api.open-meteo.com/v1/air-quality";
const WHO_PM25_24H = 15; // µg/m³, WHO 2021 guideline

const geoCache = new TtlCache({ ttlMs: 24 * 3600e3, max: 1000 });
const airCache = new TtlCache({ ttlMs: 10 * 60e3, max: 1000 });
export const clearAirCaches = () => (geoCache.clear(), airCache.clear());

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
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Upstream ${r.status}`);
  return r.json();
}

// Cleanest and dirtiest two-hour windows between 06:00 and 20:00 over roughly the next day.
export function findWindows(times, pm) {
  const out = [];
  for (let i = 0; i < times.length - 1 && out.length < 26; i++) {
    const h = Number(times[i].slice(11, 13));
    if (h < 6 || h > 18 || pm[i] == null || pm[i + 1] == null) continue;
    out.push({
      start: times[i].slice(11, 16),
      end: `${String(h + 2).padStart(2, "0")}:00`,
      day: times[i].slice(0, 10),
      avg: Math.round((pm[i] + pm[i + 1]) / 2),
    });
  }
  if (!out.length) return {};
  const sorted = [...out].sort((a, b) => a.avg - b.avg);
  return { best: sorted[0], worst: sorted[sorted.length - 1] };
}

async function geocode(city) {
  const key = city.toLowerCase();
  const hit = geoCache.get(key);
  if (hit) return hit;
  const g = await getJson(`${GEO}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
  const p = g.results?.[0];
  if (!p) return null;
  return geoCache.set(key, { name: p.name, admin1: p.admin1, country: p.country, latitude: p.latitude, longitude: p.longitude });
}

const round1 = (v) => (v == null ? null : Math.round(v * 10) / 10);

// Returns null when the place or data can't be found; callers fall back to the AQI band the person picked.
export async function getAir(city) {
  try {
    const p = await geocode(city);
    if (!p) return null;
    const key = `${p.latitude},${p.longitude}`;
    const hit = airCache.get(key);
    if (hit) return hit;
    const vars = "pm2_5,pm10,nitrogen_dioxide,carbon_monoxide";
    const a = await getJson(
      `${AQ}?latitude=${p.latitude}&longitude=${p.longitude}&current=us_aqi,${vars}&hourly=${vars}&forecast_days=2&timezone=auto`,
    );
    const c = a.current || {};
    const nowKey = (c.time || "").slice(0, 13);
    const idx = Math.max(
      a.hourly.time.findIndex((t) => t.slice(0, 13) >= nowKey),
      0,
    );
    const times = a.hourly.time.slice(idx);
    const pms = a.hourly.pm2_5.slice(idx);
    const w = findWindows(times, pms);
    const next24 = (k) => (a.hourly[k] || []).slice(idx, idx + 24).map(round1);
    // Next 24 hours of PM2.5 for the "when to go out" chart.
    const hourly = times
      .slice(0, 24)
      .map((t, i) => ({ day: t.slice(0, 10), t: t.slice(11, 16), pm: pms[i] == null ? null : Math.round(pms[i]) }));
    return airCache.set(key, {
      place: [p.name, p.admin1, p.country].filter(Boolean).join(", "),
      usAqi: c.us_aqi ?? null,
      category: category(c.us_aqi),
      pm25: c.pm2_5 ?? null,
      pm10: c.pm10 ?? null,
      no2: c.nitrogen_dioxide ?? null,
      co: c.carbon_monoxide ?? null, // µg/m³
      pm25xWho: c.pm2_5 != null ? Math.round((c.pm2_5 / WHO_PM25_24H) * 10) / 10 : null,
      cleanestWindow: w.best || null,
      dirtiestWindow: w.worst || null,
      hourly,
      series: { pm25: next24("pm2_5"), pm10: next24("pm10"), no2: next24("nitrogen_dioxide"), co: next24("carbon_monoxide") },
      asOf: c.time || null,
      source: "Open-Meteo air quality (US AQI scale)",
    });
  } catch {
    return null;
  }
}
