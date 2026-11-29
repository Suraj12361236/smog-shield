import { el } from "./dom.js";
import { t } from "./i18n.js";
import { itemKey, tallyCounts } from "./plan-model.js";

const STORAGE_KEY = "ss_done";

/** Which actions the person has ticked, remembered in this browser only. */
const doneStore = {
  load() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  },
  save(done) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
    } catch {
      /* storage may be blocked */
    }
  },
};

/** Updates the "you've committed to N actions" line. */
export function updateTally(plan, tally) {
  const { n, large } = tallyCounts(plan, doneStore.load());
  tally.textContent = n ? t(n === 1 ? "tallyOne" : "tallyN", { n, l: large }) : t("tallyNone");
}

function details(item) {
  const body = el("div");
  body.appendChild(el("b", null, item.action));
  body.appendChild(el("div", "why", `${t("why")}: ${item.why}`));
  if (item.impact) {
    const badge = el("span", "imp", `${t("impact")}: ${item.impact}`);
    badge.dataset.l = item.impactLevel;
    body.appendChild(badge);
  }
  return body;
}

/**
 * One tickable action with its explanation and impact badge.
 * @param {import("./types.js").PlanItem} item
 * @param {import("./types.js").Plan} plan
 * @param {HTMLElement} tally  the summary line to refresh when something is ticked
 */
export function renderItem(item, plan, tally) {
  const row = el("label", "item");
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = Boolean(doneStore.load()[itemKey(item.action)]);
  row.classList.toggle("done", box.checked);
  box.addEventListener("change", () => {
    const done = doneStore.load();
    if (box.checked) done[itemKey(item.action)] = 1;
    else delete done[itemKey(item.action)];
    doneStore.save(done);
    row.classList.toggle("done", box.checked);
    updateTally(plan, tally);
  });
  row.append(box, details(item));
  return row;
}
