import { el } from "./dom.js";
import { t } from "./i18n.js";
import { api } from "./api.js";

const MAX_QUESTION = 400;

/**
 * The "ask a follow-up" box. Answers appear in a polite live region; failures are shown as errors.
 * @param {import("./types.js").AppContext} ctx
 */
export function renderFollowUp(ctx) {
  const section = el("div", "sec fu");
  section.appendChild(el("h3", null, `💬 ${t("fu")}`));

  const label = el("label", "sr-only", t("askLabel"));
  label.htmlFor = "fu-q";
  const input = el("input");
  Object.assign(input, { id: "fu-q", maxLength: MAX_QUESTION, placeholder: t("askPh") });
  const ask = el("button", "ghost", t("ask"));
  ask.type = "button";
  const row = el("div", "row");
  row.append(input, ask);

  const answer = el("div", "ans");
  answer.hidden = true;
  answer.setAttribute("aria-live", "polite");

  async function send() {
    const question = input.value.trim();
    if (!question) return;
    Object.assign(answer, { hidden: false, className: "ans", textContent: t("thinking") });
    ask.disabled = true;
    try {
      answer.textContent = (await api("/api/followup", { question, plan: ctx.plan, profile: ctx.profile })).answer;
    } catch (e) {
      Object.assign(answer, { className: "ans err", textContent: e.message });
    }
    ask.disabled = false;
  }

  ask.addEventListener("click", send);
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    send();
  });
  section.append(label, row, answer);
  return section;
}
