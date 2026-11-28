import { $, el } from "./dom.js";
import { t, getLang } from "./i18n.js";
import { api } from "./api.js";
import { itemKey, tallyCounts, planToText } from "./logic.js";

const store = {
  get() {
    try {
      return JSON.parse(localStorage.getItem("ss_done") || "{}");
    } catch {
      return {};
    }
  },
  set(v) {
    try {
      localStorage.setItem("ss_done", JSON.stringify(v));
    } catch {
      /* storage may be blocked */
    }
  },
};

function updateTally(plan, tally) {
  const { n, large } = tallyCounts(plan, store.get());
  tally.textContent = n ? t(n === 1 ? "tallyOne" : "tallyN", { n, l: large }) : t("tallyNone");
}

function renderItem(it, plan, tally) {
  const done = store.get();
  const row = el("label", "item");
  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.checked = !!done[itemKey(it.action)];
  const body = el("div");
  body.appendChild(el("b", null, it.action));
  body.appendChild(el("div", "why", `${t("why")}: ${it.why}`));
  if (it.impact) {
    const badge = el("span", "imp", `${t("impact")}: ${it.impact}`);
    badge.dataset.l = it.impactLevel;
    body.appendChild(badge);
  }
  row.classList.toggle("done", cb.checked);
  cb.addEventListener("change", () => {
    const d = store.get();
    if (cb.checked) d[itemKey(it.action)] = 1;
    else delete d[itemKey(it.action)];
    store.set(d);
    row.classList.toggle("done", cb.checked);
    updateTally(plan, tally);
  });
  row.append(cb, body);
  return row;
}

function followUp(ctx) {
  const fu = el("div", "sec fu");
  fu.appendChild(el("h3", null, `💬 ${t("fu")}`));
  const label = el("label", "sr-only", t("askLabel"));
  label.htmlFor = "fu-q";
  const row = el("div", "row");
  const inp = el("input");
  Object.assign(inp, { id: "fu-q", maxLength: 400, placeholder: t("askPh") });
  const ask = el("button", "ghost", t("ask"));
  ask.type = "button";
  row.append(inp, ask);
  const ans = el("div", "ans");
  ans.hidden = true;
  ans.setAttribute("aria-live", "polite");
  const send = async () => {
    const q = inp.value.trim();
    if (!q) return;
    ans.hidden = false;
    ans.className = "ans";
    ans.textContent = t("thinking");
    ask.disabled = true;
    try {
      ans.textContent = (await api("/api/followup", { question: q, plan: ctx.plan, profile: ctx.profile })).answer;
    } catch (e) {
      ans.className = "ans err";
      ans.textContent = e.message;
    }
    ask.disabled = false;
  };
  ask.addEventListener("click", send);
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      send();
    }
  });
  fu.append(label, row, ans);
  return fu;
}

export function renderPlan(ctx, source) {
  const { plan } = ctx;
  const out = $("plan");
  out.textContent = "";
  const h = el("h2", null, t("planH"));
  h.id = "plan-h";
  h.tabIndex = -1;
  const tally = el("p", "tally");
  tally.setAttribute("aria-live", "polite");
  const body = el("div", "generated");
  body.lang = ctx.profile?.lang || getLang(); // the language the plan was generated in
  body.appendChild(el("p", "sum", plan.summary));
  out.append(h, tally, body);
  plan.sections.forEach((s) => {
    const sec = el("div", "sec");
    sec.appendChild(el("h3", null, `${s.icon} ${s.title}`));
    s.items.forEach((it) => sec.appendChild(renderItem(it, plan, tally)));
    body.appendChild(sec);
  });
  updateTally(plan, tally);
  out.appendChild(followUp(ctx));

  const actions = el("div", "actions");
  const print = el("button", "ghost", t("print"));
  print.type = "button";
  print.addEventListener("click", () => window.print());
  const copy = el("button", "ghost", t("copy"));
  copy.type = "button";
  copy.addEventListener("click", async () => {
    const text = planToText(plan, ctx.air, { why: t("why"), impact: t("impact") });
    try {
      await navigator.clipboard.writeText(text);
      $("status").textContent = t("copied");
    } catch {
      /* clipboard blocked */
    }
  });
  actions.append(print, copy);
  out.appendChild(actions);
  out.appendChild(el("p", "note", `${source === "fallback" ? `${t("fallbackNote")} ` : ""}${t("note")}`));
  return h;
}
