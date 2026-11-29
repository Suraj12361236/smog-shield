// Health guidance for a given AQI. Bands follow the standard US AQI health categories.

/**
 * Upper AQI limit of each guidance band; anything above the last one is the highest band.
 * @type {[number, string][]}
 */
const BAND_LIMITS = [
  [50, "g0"],
  [100, "g1"],
  [150, "g2"],
  [200, "g3"],
  [300, "g4"],
];
const HIGHEST_BAND = "g5";

/** Which set of health tips fits each band: L (low), M (middle) or H (high). */
const TIP_SETS = { g0: "L", g1: "L", g2: "M", g3: "M", g4: "H", g5: "H" };

const SENSITIVE_GROUPS = ["Young children", "Older adults", "Pregnancy", "Asthma / heart / lung condition"];

/**
 * Guidance band for an AQI value, as a translation key ("g0" to "g5").
 * @param {number | string | null | undefined} aqi
 * @returns {string | null} null when the value is missing or not a number
 */
export function guidanceKey(aqi) {
  if (aqi == null || aqi === "") return null;
  const n = Number(aqi);
  if (!Number.isFinite(n)) return null;
  const band = BAND_LIMITS.find(([limit]) => n <= limit);
  return band ? band[1] : HIGHEST_BAND;
}

/**
 * Which set of health tips to show: "L", "M" or "H".
 * @param {number | null | undefined} aqi
 * @returns {"L" | "M" | "H" | null}
 */
export function tipSet(aqi) {
  const key = guidanceKey(aqi);
  return key ? TIP_SETS[key] : null;
}

/**
 * True when anyone in the household is more sensitive to smog.
 * @param {string[]} [household]
 */
export const hasSensitive = (household = []) => household.some((member) => SENSITIVE_GROUPS.includes(member));
