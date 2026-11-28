// Rule-based plan used when no LLM key is configured, the model fails or the daily budget is spent.
// This file decides WHICH advice applies; the wording lives in src/locales/fallback.*.js.
import en from "./locales/fallback.en.js";
import hi from "./locales/fallback.hi.js";

const LOCALES = { en, hi };

/**
 * @typedef {object} Flags
 * @property {boolean} sensitive  children, older adults, pregnancy or a lung/heart condition at home
 * @property {boolean} solid      cooking or heating with wood, biomass or coal
 * @property {boolean} car        commutes by car or two-wheeler
 * @property {boolean} community  plan is for a school, society or workplace
 * @property {import("./types.js").AirWindow | undefined} win  cleanest upcoming window, if known
 */

/** @returns {Flags} */
const flagsFor = (profile, air) => ({
  sensitive: profile.household.some((w) => /children|Older|Pregnan|Asthma/.test(w)),
  solid: /Wood|chulha|biomass|coal/i.test(profile.cooking),
  car: /Car|Two-wheeler/.test(profile.commute),
  community: profile.mode === "community",
  win: air?.cleanestWindow ?? undefined,
});

/**
 * @param {string} key  item id, which is also the key in the locale files
 * @param {import("./types.js").ImpactLevel} level  how much it matters (language independent)
 * @returns {[string, import("./types.js").ImpactLevel]}
 */
const item = (key, level) => [key, level];

/** The sections, the items in each, and how much each item matters. */
function outline(f) {
  return [
    {
      id: "routine",
      icon: "🗓️",
      items: [
        item(f.win ? "timingWindow" : "timingGeneral", "moderate"),
        item(f.sensitive ? "activitySensitive" : "activityGeneral", "large"),
        item("mask", "large"),
      ],
    },
    {
      id: "indoor",
      icon: "🏠",
      items: [
        item("ventilate", "moderate"),
        item("purifier", "large"),
        item("mop", "small"),
        item(f.solid ? "cookSolid" : "cookGas", f.solid ? "large" : "moderate"),
      ],
    },
    {
      id: "swaps",
      icon: "🌱",
      items: [
        item(f.car ? "commuteCar" : "commuteGreen", "moderate"),
        item("burning", "large"),
        ...(f.community ? [] : [item("noIdlingPledge", "moderate")]),
      ],
    },
    ...(f.community
      ? [
          {
            id: "community",
            icon: "🤝",
            items: [
              item("aqiRule", "large"),
              item("gateNoIdling", "moderate"),
              item("cleanRoom", "large"),
              item("reportBurning", "moderate"),
            ],
          },
        ]
      : []),
    { id: "watch", icon: "⚠️", items: [item("warning", "large")] },
  ];
}

/**
 * @param {import("./types.js").Profile} profile
 * @param {import("./types.js").Air | null} air
 * @returns {import("./types.js").Plan}
 */
export function buildFallback(profile, air) {
  const flags = flagsFor(profile, air);
  const text = LOCALES[profile.lang] ?? en;
  const resolve = (value) => (typeof value === "function" ? value(flags) : value);

  const sections = outline(flags).map(({ id, icon, items }) => ({
    title: text.titles[id],
    icon,
    items: items.map(([key, impactLevel]) => ({
      action: resolve(text.items[key].action),
      why: text.items[key].why,
      impact: text.items[key].impact,
      impactLevel,
    })),
  }));

  return {
    summary: air?.usAqi != null ? text.summary.withAir(air) : text.summary.noAir,
    level: air?.category || "Unhealthy",
    sections,
  };
}
