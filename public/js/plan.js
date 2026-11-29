import { $, el } from "./dom.js";
import { t, getLang } from "./i18n.js";
import { planToText } from "./plan-model.js";
import { renderItem, updateTally } from "./checklist.js";
import { renderFollowUp } from "./followup.js";
import { sharePlan } from "./share.js";

function renderSection(section, plan, tally) {
  const wrap = el("div", "sec");
  wrap.appendChild(el("h3", null, `${section.icon} ${section.title}`));
  section.items.forEach((item) => wrap.appendChild(renderItem(item, plan, tally)));
  return wrap;
}

function renderActions(ctx) {
  const print = el("button", "ghost", t("print"));
  print.type = "button";
  print.addEventListener("click", () => window.print());

  const copy = el("button", "ghost", t("copy"));
  copy.type = "button";
  copy.addEventListener("click", async () => {
    const text = planToText(ctx.plan, ctx.air, { why: t("why"), impact: t("impact") });
    try {
      await navigator.clipboard.writeText(text);
      $("status").textContent = t("copied");
    } catch {
      /* clipboard may be blocked */
    }
  });

  const share = el("button", "ghost", t("share"));
  share.type = "button";
  share.addEventListener("click", async () => {
    const outcome = await sharePlan(ctx);
    if (outcome !== "cancelled") $("status").textContent = t(outcome === "shared" ? "shared" : "shareOpened");
  });

  const actions = el("div", "actions");
  actions.append(print, copy, share);
  return actions;
}

/**
 * Draws the personal plan into #plan and returns its heading so the caller can move focus there.
 * @param {import("./types.js").AppContext} ctx
 * @param {"ai" | "fallback"} source
 */
export function renderPlan(ctx, source) {
  const out = $("plan");
  out.textContent = "";

  const heading = el("h2", null, t("planH"));
  heading.id = "plan-h";
  heading.tabIndex = -1;

  const tally = el("p", "tally");
  tally.setAttribute("aria-live", "polite");

  const generated = el("div", "generated");
  generated.lang = ctx.profile?.lang || getLang(); // the language the plan was written in
  generated.appendChild(el("p", "sum", ctx.plan.summary));
  ctx.plan.sections.forEach((section) => generated.appendChild(renderSection(section, ctx.plan, tally)));

  const note = `${source === "fallback" ? `${t("fallbackNote")} ` : ""}${t("note")}`;
  out.append(heading, tally, generated, renderFollowUp(ctx), renderActions(ctx), el("p", "note", note));
  updateTally(ctx.plan, tally);
  return heading;
}
