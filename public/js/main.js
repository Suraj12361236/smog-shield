import { $ } from "./dom.js";
import { applyStatic, setLang, getLang, t } from "./i18n.js";
import { api } from "./api.js";
import { renderAir } from "./air.js";
import { renderPlan } from "./plan.js";
import { greetingKey } from "./logic.js";

const ctx = { plan: null, profile: null, air: null, source: "ai" };
const CITY_KEY = "ss_city";

const selectedHousehold = () =>
  [...document.querySelectorAll('.chip[aria-pressed="true"]')].map((c) => /** @type {HTMLElement} */ (c).dataset.v);

function showError(msg) {
  const box = $("error");
  box.textContent = msg;
  box.hidden = !msg;
}

function rememberCity(city) {
  try {
    localStorage.setItem(CITY_KEY, city);
  } catch {
    /* storage may be blocked */
  }
}

/** Greeting, sub-line, live badge and sidebar city all follow the current reading and language. */
function renderHeader() {
  $("greet").textContent = t(greetingKey(new Date().getHours()));
  const name = ctx.air?.place ? ctx.air.place.split(",")[0] : $("city").value.trim();
  $("greet-sub").textContent = name ? t("greetSub", { city: name }) : t("greetNone");
  $("live").hidden = !ctx.air;
  $("side-city").textContent = ctx.air?.place || "";
  $("side-city-wrap").hidden = !ctx.air;
}

function readProfile() {
  return {
    city: $("city").value.trim(),
    aqiBand: $("aqiBand").value,
    household: selectedHousehold(),
    commute: $("commute").value,
    home: $("home").value,
    cooking: $("cooking").value,
    budget: $("budget").value,
    notes: $("notes").value.trim(),
    mode: /** @type {HTMLInputElement} */ (document.querySelector('input[name="mode"]:checked')).value,
    lang: getLang(),
  };
}

async function checkAir() {
  const city = $("city").value.trim();
  showError("");
  if (!city) {
    showError(t("errCity"));
    $("city").focus();
    return;
  }
  const btn = $("check");
  btn.disabled = true;
  try {
    const { air } = await api(`/api/aqi?city=${encodeURIComponent(city)}`);
    ctx.air = air;
    renderAir(air, selectedHousehold());
    rememberCity(city);
    $("status").textContent = `${air.place}: US AQI ${air.usAqi}`;
  } catch (e) {
    ctx.air = null;
    renderAir(null);
    showError(e.message);
  }
  renderHeader();
  btn.disabled = false;
}

document.querySelectorAll(".chip").forEach((c) =>
  c.addEventListener("click", () => {
    c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") === "true" ? "false" : "true");
    if (ctx.air) renderAir(ctx.air, selectedHousehold());
  }),
);

$("lang").addEventListener("click", () => {
  setLang(getLang() === "en" ? "hi" : "en");
  renderHeader();
  renderAir(ctx.air, ctx.profile?.household ?? selectedHousehold());
  if (ctx.plan) renderPlan(ctx, ctx.source);
  else $("plan-h").textContent = t("planH");
});

$("check").addEventListener("click", checkAir);
$("city").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    checkAir();
  }
});
$("city").addEventListener("input", () => {
  if (!ctx.air) renderHeader();
});

$("cta-community").addEventListener("click", () => {
  /** @type {HTMLInputElement} */ (document.querySelector('input[name="mode"][value="community"]')).checked = true;
});

const openLearn = () => {
  if (window.location.hash === "#learn") $("learn").open = true;
};
window.addEventListener("hashchange", openLearn);

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  showError("");
  if (!$("city").value.trim()) {
    showError(t("errCity"));
    $("city").focus();
    return;
  }
  const btn = $("go");
  btn.disabled = true;
  btn.textContent = t("going");
  $("status").textContent = t("reading");
  try {
    const data = await api("/api/plan", readProfile());
    Object.assign(ctx, { plan: data.plan, profile: data.profile, air: data.air, source: data.source });
    renderAir(data.air, data.profile.household);
    renderHeader();
    rememberCity(data.profile.city);
    renderPlan(ctx, data.source).focus();
    $("status").textContent = t("ready");
  } catch (err) {
    showError(err.message);
    $("status").textContent = "";
  }
  btn.disabled = false;
  btn.textContent = t("go");
});

applyStatic();
openLearn();
try {
  const saved = localStorage.getItem(CITY_KEY);
  if (saved) {
    $("city").value = saved;
    checkAir();
  }
} catch {
  /* storage may be blocked */
}
renderHeader();
