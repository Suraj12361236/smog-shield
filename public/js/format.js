// Time formatting for the dashboard.

/**
 * "14:00" becomes "2 PM" in English; other languages keep the 24-hour clock.
 * @param {string} hhmm
 * @param {string} [lang]
 */
export function fmtClock(hhmm, lang = "en") {
  if (lang !== "en") return hhmm;
  const [hours, minutes] = hhmm.split(":").map(Number);
  const clock = `${hours % 12 || 12}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""}`;
  return `${clock} ${hours < 12 ? "AM" : "PM"}`;
}

/**
 * "2 PM – 4 PM" for a window, or a dash when there is none.
 * @param {import("./types.js").AirWindow | null | undefined} window
 * @param {string} [lang]
 */
export const fmtRange = (window, lang = "en") => (window ? `${fmtClock(window.start, lang)} – ${fmtClock(window.end, lang)}` : "–");

const NOON = 12;
const EVENING_START = 17;

/**
 * Which greeting to show for an hour of the day (0 to 23), as a translation key.
 * @param {number} hour
 */
export const greetingKey = (hour) => (hour < NOON ? "greetM" : hour < EVENING_START ? "greetA" : "greetE");
