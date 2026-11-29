// Pure helpers about a plan: which actions are ticked, how many matter most, and a plain-text copy.

const ITEM_KEY_LENGTH = 60;

/**
 * Stable key for remembering that an action was ticked.
 * @param {string} action
 */
export const itemKey = (action) => String(action).slice(0, ITEM_KEY_LENGTH);

/**
 * How many actions are ticked, and how many of those have a large impact.
 * @param {import("./types.js").Plan} plan
 * @param {Record<string, unknown>} done  ticked actions, keyed by itemKey
 */
export function tallyCounts(plan, done) {
  const picked = plan.sections.flatMap((s) => s.items).filter((i) => done[itemKey(i.action)]);
  return { n: picked.length, large: picked.filter((i) => i.impactLevel === "large").length };
}

/**
 * The plan as shareable plain text.
 * @param {import("./types.js").Plan} plan
 * @param {import("./types.js").Air | null} air
 * @param {{ why: string, impact: string }} [labels]  translated labels for the two explanation lines
 */
export function planToText(plan, air, labels = { why: "Why it works", impact: "Your impact" }) {
  const head = air?.usAqi != null ? `${air.place}: US AQI ${air.usAqi} (${air.category})\n` : "";
  const item = (i) => `- ${i.action}\n  ${labels.why}: ${i.why}\n  ${labels.impact}: ${i.impact}`;
  const section = (s) => `${s.icon} ${s.title}\n${s.items.map(item).join("\n")}`;
  return `${head}${plan.summary}\n\n${plan.sections.map(section).join("\n\n")}\n`;
}

const SHARE_ACTIONS = 3;

/**
 * A short, plain-text version of the plan for messaging apps: today's reading and the most important actions.
 * The final section (warning signs) is left out because it lists symptoms, not actions.
 * No link is included, so sharing never points strangers at the app.
 * @param {import("./types.js").Plan} plan
 * @param {import("./types.js").Air | null} air
 * @param {{ top: string, disclaimer: string }} labels  translated headings
 */
export function planToShareText(plan, air, labels) {
  const sections = plan.sections.length > 1 ? plan.sections.slice(0, -1) : plan.sections;
  const actions = sections.flatMap((s) => s.items);
  const ranked = [...actions.filter((i) => i.impactLevel === "large"), ...actions.filter((i) => i.impactLevel !== "large")];
  const head = air?.usAqi != null ? `Smog Shield, ${air.place}: US AQI ${air.usAqi} (${air.category})` : "Smog Shield";
  const lines = ranked.slice(0, SHARE_ACTIONS).map((item, i) => `${i + 1}. ${item.action}`);
  return [head, labels.top, ...lines, labels.disclaimer].join("\n");
}
