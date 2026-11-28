import { $ } from "./dom.js";
import { applyStatic, setLang, getLang, t } from "./i18n.js";
import { api } from "./api.js";
import { renderAir } from "./air.js";
import { renderPlan } from "./plan.js";
import { renderHeader } from "./header.js";
import { readProfile, selectedHousehold } from "./profile.js";

/** @type {import("./types.js").AppContext} */
const ctx = { plan: null, profile: null, air: null, source: "ai" };
const CITY_KEY = "ss_city";

function showError(message) {
  const box = $("error");
  box.textContent = message;
  box.hidden = !message;
}

function rememberCity(city) {
  try {
    localStorage.setItem(CITY_KEY, city);
  } catch {
    /* storage may be blocked */
  }
}

const refreshHeader = () => renderHeader(ctx, $("city").value.trim());

/** Returns true when a city has been typed; otherwise shows an error and focuses the box. */
function requireCity() {
  showError("");
  if ($("city").value.trim()) return true;
  showError(t("errCity"));
  $("city").focus();
  return false;
}

async function checkAir() {
  if (!requireCity()) return;
  const button = $("check");
  button.disabled = true;
  try {
    const { air } = await api(`/api/aqi?city=${encodeURIComponent($("city").value.trim())}`);
    ctx.air = air;
    renderAir(air, selectedHousehold());
    rememberCity($("city").value.trim());
    $("status").textContent = `${air.place}: US AQI ${air.usAqi}`;
  } catch (e) {
    ctx.air = null;
    renderAir(null);
    showError(e.message);
  }
  refreshHeader();
  button.disabled = false;
}

async function buildPlan(event) {
  event.preventDefault();
  if (!requireCity()) return;
  const button = $("go");
  button.disabled = true;
  button.textContent = t("going");
  $("status").textContent = t("reading");
  try {
    const data = await api("/api/plan", readProfile());
    Object.assign(ctx, { plan: data.plan, profile: data.profile, air: data.air, source: data.source });
    renderAir(data.air, data.profile.household);
    refreshHeader();
    rememberCity(data.profile.city);
    renderPlan(ctx, data.source).focus();
    $("status").textContent = t("ready");
  } catch (err) {
    showError(err.message);
    $("status").textContent = "";
  }
  button.disabled = false;
  button.textContent = t("go");
}

function toggleLanguage() {
  setLang(getLang() === "en" ? "hi" : "en");
  refreshHeader();
  renderAir(ctx.air, ctx.profile?.household ?? selectedHousehold());
  if (ctx.plan) renderPlan(ctx, ctx.source);
  else $("plan-h").textContent = t("planH");
}

function toggleChip(chip) {
  chip.setAttribute("aria-pressed", chip.getAttribute("aria-pressed") === "true" ? "false" : "true");
  if (ctx.air) renderAir(ctx.air, selectedHousehold());
}

const openLearnPanel = () => {
  if (window.location.hash === "#learn") $("learn").open = true;
};

function wireEvents() {
  document.querySelectorAll(".chip").forEach((chip) => chip.addEventListener("click", () => toggleChip(chip)));
  $("lang").addEventListener("click", toggleLanguage);
  $("check").addEventListener("click", checkAir);
  $("city").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    checkAir();
  });
  $("city").addEventListener("input", () => {
    if (!ctx.air) refreshHeader();
  });
  $("cta-community").addEventListener("click", () => {
    /** @type {HTMLInputElement} */ (document.querySelector('input[name="mode"][value="community"]')).checked = true;
  });
  $("form").addEventListener("submit", buildPlan);
  window.addEventListener("hashchange", openLearnPanel);
}

function restoreLastCity() {
  try {
    const saved = localStorage.getItem(CITY_KEY);
    if (!saved) return;
    $("city").value = saved;
    checkAir();
  } catch {
    /* storage may be blocked */
  }
}

wireEvents();
applyStatic();
openLearnPanel();
restoreLastCity();
refreshHeader();
