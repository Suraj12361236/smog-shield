// Input cleaning: everything from the browser is untrusted.
export const WHO = ["Young children", "Older adults", "Pregnancy", "Asthma / heart / lung condition", "Pets"];
const MODES = ["household", "community"];
const LANGS = ["en", "hi"];

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/g;
/**
 * Turns any value into trimmed text without control characters, cut to `max` characters.
 * @param {unknown} s
 * @param {number} max
 */
export const clean = (s, max) =>
  String(s ?? "")
    .replace(CONTROL, " ")
    .trim()
    .slice(0, max);

/**
 * Turns untrusted request data into a safe profile. Unknown values are dropped and text is capped.
 * @param {unknown} body
 * @returns {import("./types.js").Profile}
 */
export function readProfile(body) {
  /** @type {Record<string, any>} */
  const b = body && typeof body === "object" ? body : {};
  return {
    city: clean(b.city, 80),
    aqiBand: clean(b.aqiBand, 60),
    household: [...new Set(Array.isArray(b.household) ? b.household : [])].filter((w) => WHO.includes(w)),
    commute: clean(b.commute, 60),
    home: clean(b.home, 60),
    cooking: clean(b.cooking, 80),
    budget: clean(b.budget, 60),
    notes: clean(b.notes, 400),
    mode: MODES.includes(b.mode) ? b.mode : "household",
    lang: LANGS.includes(b.lang) ? b.lang : "en",
  };
}
