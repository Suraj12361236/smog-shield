// Shape and size limits for plans, whether they come from the model or back from the browser.
export const LEVELS = ["small", "moderate", "large"];

/**
 * Checks and size-limits a plan, whether it came from the model or back from the browser. Throws if unusable.
 * @param {any} plan
 * @returns {import("./types.js").Plan}
 */
export function normalisePlan(plan) {
  if (!plan || typeof plan !== "object" || !Array.isArray(plan.sections)) throw new Error("Bad plan shape");
  const sections = plan.sections
    .filter((s) => s && Array.isArray(s.items))
    .slice(0, 6)
    .map((s) => ({
      title: String(s.title || "").slice(0, 80),
      icon: String(s.icon || "").slice(0, 4),
      items: s.items
        .filter((i) => i && i.action)
        .slice(0, 6)
        .map((i) => ({
          action: String(i.action).slice(0, 300),
          why: String(i.why || "").slice(0, 400),
          impact: String(i.impact || "").slice(0, 300),
          impactLevel: LEVELS.includes(i.impactLevel) ? i.impactLevel : "moderate",
        })),
    }))
    .filter((s) => s.items.length);
  if (!sections.length) throw new Error("Empty plan");
  return {
    summary: String(plan.summary || "").slice(0, 500),
    level: String(plan.level || "Unhealthy").slice(0, 40),
    sections,
  };
}
