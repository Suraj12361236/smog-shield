// Pure helpers with no DOM access, so they can be unit-tested in Node.
export const itemKey = (action) => String(action).slice(0, 60);

export const pinPercent = (aqi) => Math.min(Math.max(Number(aqi) || 0, 0) / 500, 1) * 100;

export function tallyCounts(plan, done) {
  const picked = plan.sections.flatMap((s) => s.items).filter((i) => done[itemKey(i.action)]);
  return { n: picked.length, large: picked.filter((i) => i.impactLevel === "large").length };
}

export function planToText(plan, air, labels = { why: "Why it works", impact: "Your impact" }) {
  const head = air?.usAqi != null ? `${air.place}: US AQI ${air.usAqi} (${air.category})\n` : "";
  const body = plan.sections
    .map(
      (s) =>
        `${s.icon} ${s.title}\n${s.items.map((i) => `- ${i.action}\n  ${labels.why}: ${i.why}\n  ${labels.impact}: ${i.impact}`).join("\n")}`,
    )
    .join("\n\n");
  return `${head}${plan.summary}\n\n${body}\n`;
}

// Activity guidance bands follow the standard US AQI health categories.
export function guidanceKey(aqi) {
  if (aqi == null || aqi === "") return null;
  const n = Number(aqi);
  if (!Number.isFinite(n)) return null;
  if (n <= 50) return "g0";
  if (n <= 100) return "g1";
  if (n <= 150) return "g2";
  if (n <= 200) return "g3";
  if (n <= 300) return "g4";
  return "g5";
}

const SENSITIVE = ["Young children", "Older adults", "Pregnancy", "Asthma / heart / lung condition"];
export const hasSensitive = (household = []) => household.some((w) => SENSITIVE.includes(w));

const inWindow = (h, w) => !!w && h.day === w.day && [0, 1].some((k) => Number(h.t.slice(0, 2)) === Number(w.start.slice(0, 2)) + k);

/** Tags each hourly value as part of the cleanest window, the worst window, or neither. */
export function markWindows(hourly = [], best, worst) {
  return hourly.map((h) => ({ ...h, kind: inWindow(h, best) ? "best" : inWindow(h, worst) ? "worst" : "" }));
}

/** Bar heights as a percentage of the tallest value, with a small floor so zero still shows. */
export function barHeights(hourly = []) {
  const max = Math.max(1, ...hourly.map((h) => h.pm ?? 0));
  return hourly.map((h) => (h.pm == null ? 0 : Math.max(4, Math.round((h.pm / max) * 100))));
}

// WHO 2021 24-hour guideline values (CO in mg/m³). Current readings are compared against them as an indication only.
const GUIDELINES = { pm25: 15, pm10: 45, no2: 25, co: 4 };

/** The four dashboard pollutants with display value, ratio to the WHO guideline and a status word. */
export function pollutants(air) {
  const defs = [
    ["pm25", "PM2.5", air.pm25, "µg/m³", 0],
    ["pm10", "PM10", air.pm10, "µg/m³", 0],
    ["no2", "NO₂", air.no2, "µg/m³", 0],
    ["co", "CO", air.co == null ? null : air.co / 1000, "mg/m³", 1],
  ];
  return defs
    .filter(([, , v]) => v != null)
    .map(([id, label, v, unit, digits]) => {
      const ratio = v / GUIDELINES[id];
      return {
        id,
        label,
        unit,
        value: Math.round(v * 10 ** digits) / 10 ** digits,
        ratio: Math.round(ratio * 10) / 10,
        status: ratio <= 1 ? "ok" : ratio <= 2.5 ? "warn" : "bad",
        series: air.series?.[id] ?? [],
      };
    });
}

/** SVG polyline points for a small trend line. Null values leave gaps instead of shifting the line. */
export function sparkPoints(values = [], w = 100, h = 28) {
  const valid = values.map((v, i) => [i, v]).filter(([, v]) => Number.isFinite(v));
  if (valid.length < 2) return "";
  const lo = Math.min(...valid.map(([, v]) => v));
  const hi = Math.max(...valid.map(([, v]) => v));
  const span = hi - lo || 1;
  return valid
    .map(([i, v]) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - lo) / span) * (h - 4)).toFixed(1)}`)
    .join(" ");
}

/** "14:00" becomes "2 PM" in English; other languages keep the 24-hour clock. */
export function fmtClock(hhmm, lang = "en") {
  if (lang !== "en") return hhmm;
  const [H, M] = hhmm.split(":").map(Number);
  return `${H % 12 || 12}${M ? `:${String(M).padStart(2, "0")}` : ""} ${H < 12 ? "AM" : "PM"}`;
}

export const fmtRange = (w, lang = "en") => (w ? `${fmtClock(w.start, lang)} – ${fmtClock(w.end, lang)}` : "–");

/** Which set of health tips fits the AQI: L (low), M (middle) or H (high). */
export function tipSet(aqi) {
  const k = guidanceKey(aqi);
  return k === "g0" || k === "g1" ? "L" : k === "g2" || k === "g3" ? "M" : k ? "H" : null;
}

export const greetingKey = (hour) => (hour < 12 ? "greetM" : hour < 17 ? "greetA" : "greetE");

/** "14:00–16:00" for a window, or a dash when there is none. Always 24-hour, so it is unambiguous for screen readers. */
export const windowText = (w) => (w ? `${w.start}–${w.end}` : "–");
