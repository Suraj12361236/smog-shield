// Pure maths for the air dashboard: gauge position, pollutant status, trend lines and the 24-hour chart.

const MAX_AQI = 500;
const WINDOW_HOURS = 2;
const MIN_BAR_PERCENT = 4; // keeps zero-ish values visible in the chart

/** Ratio to the WHO guideline above which a pollutant is shown as "warn" and "bad". Within the guideline is "ok". */
const WARN_RATIO = 1;
const BAD_RATIO = 2.5;

/**
 * The four dashboard pollutants. Guidelines are WHO 2021 24-hour values (CO in mg/m³), used only as an indication
 * against current readings.
 */
const POLLUTANTS = [
  { id: "pm25", label: "PM2.5", unit: "µg/m³", digits: 0, guideline: 15, read: (air) => air.pm25 },
  { id: "pm10", label: "PM10", unit: "µg/m³", digits: 0, guideline: 45, read: (air) => air.pm10 },
  { id: "no2", label: "NO₂", unit: "µg/m³", digits: 0, guideline: 25, read: (air) => air.no2 },
  { id: "co", label: "CO", unit: "mg/m³", digits: 1, guideline: 4, read: (air) => (air.co == null ? null : air.co / 1000) },
];

/**
 * Position of the gauge marker, 0 to 100, for an AQI on the 0 to 500 scale.
 * @param {number | string} aqi
 */
export const pinPercent = (aqi) => Math.min(Math.max(Number(aqi) || 0, 0) / MAX_AQI, 1) * 100;

const statusFor = (ratio) => (ratio <= WARN_RATIO ? "ok" : ratio <= BAD_RATIO ? "warn" : "bad");

/**
 * The dashboard pollutants with display value, ratio to the WHO guideline and a status word.
 * Readings the server did not provide are skipped.
 * @param {import("./types.js").Air} air
 */
export function pollutants(air) {
  return POLLUTANTS.map((p) => ({ ...p, raw: p.read(air) }))
    .filter((p) => p.raw != null)
    .map(({ id, label, unit, digits, guideline, raw }) => {
      const ratio = raw / guideline;
      return {
        id,
        label,
        unit,
        value: Math.round(raw * 10 ** digits) / 10 ** digits,
        ratio: Math.round(ratio * 10) / 10,
        status: statusFor(ratio),
        series: air.series?.[id] ?? [],
      };
    });
}

/**
 * SVG polyline points for a small trend line. Null values leave gaps instead of shifting the line.
 * @param {(number | null)[]} [values]
 * @param {number} [width]
 * @param {number} [height]
 * @returns {string} empty when there are fewer than two usable values
 */
export function sparkPoints(values = [], width = 100, height = 28) {
  const valid = values.map((v, i) => [i, v]).filter(([, v]) => Number.isFinite(v));
  if (valid.length < 2) return "";
  const lo = Math.min(...valid.map(([, v]) => v));
  const span = Math.max(...valid.map(([, v]) => v)) - lo || 1;
  const x = (i) => ((i / (values.length - 1)) * width).toFixed(1);
  const y = (v) => (height - 2 - ((v - lo) / span) * (height - 4)).toFixed(1);
  return valid.map(([i, v]) => `${x(i)},${y(v)}`).join(" ");
}

const inWindow = (hour, window) => {
  if (!window || hour.day !== window.day) return false;
  const start = Number(window.start.slice(0, 2));
  const h = Number(hour.t.slice(0, 2));
  return h >= start && h < start + WINDOW_HOURS;
};

/**
 * Tags each hourly value as part of the cleanest window, the worst window, or neither.
 * @param {import("./types.js").Air["hourly"]} [hourly]
 * @param {import("./types.js").AirWindow | null} [best]
 * @param {import("./types.js").AirWindow | null} [worst]
 */
export function markWindows(hourly = [], best, worst) {
  return hourly.map((hour) => ({ ...hour, kind: inWindow(hour, best) ? "best" : inWindow(hour, worst) ? "worst" : "" }));
}

/**
 * Bar heights as a percentage of the tallest value, with a small floor so low values still show.
 * @param {{ pm: number | null }[]} [hourly]
 */
export function barHeights(hourly = []) {
  const max = Math.max(1, ...hourly.map((h) => h.pm ?? 0));
  return hourly.map((h) => (h.pm == null ? 0 : Math.max(MIN_BAR_PERCENT, Math.round((h.pm / max) * 100))));
}

/**
 * "14:00–16:00" for a window, or a dash when there is none. Always 24-hour, so it is unambiguous for screen readers.
 * @param {import("./types.js").AirWindow | null | undefined} window
 */
export const windowText = (window) => (window ? `${window.start}–${window.end}` : "–");
