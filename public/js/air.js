import { $, el } from "./dom.js";
import { t, catLabel, getLang } from "./i18n.js";
import { svgEl } from "./svg.js";
import { gauge } from "./gauge.js";
import { renderChartCard } from "./chart.js";
import { guidanceKey, hasSensitive, tipSet } from "./guidance.js";
import { pollutants, sparkPoints } from "./air-metrics.js";
import { fmtClock, fmtRange } from "./format.js";

const TIPS_PER_SET = 3;
const HOUSEHOLD = {
  "Young children": ["👶", "kids"],
  "Older adults": ["🧓", "elders"],
  Pregnancy: ["🤰", "preg"],
  "Asthma / heart / lung condition": ["🫁", "resp"],
  Pets: ["🐾", "pets"],
};

/** Decorative icons are hidden from screen readers, which get the text next to them. */
function icon(text) {
  const span = el("span", null, text);
  span.setAttribute("aria-hidden", "true");
  return span;
}

function updatedText(asOf) {
  if (!asOf) return "";
  const [day, time] = asOf.split("T");
  const [y, m, d] = day.split("-").map(Number);
  const locale = getLang() === "hi" ? "hi-IN" : "en-IN";
  const date = new Date(y, m - 1, d).toLocaleDateString(locale, { day: "numeric", month: "short" });
  return t("updated", { time: fmtClock(time.slice(0, 5), getLang()), date });
}

function renderAqi(air) {
  const body = $("aqi-body");
  body.textContent = "";
  const wrap = el("div", "gauge");
  const center = el("div", "gauge-center");
  center.appendChild(el("p", "big", String(air.usAqi)));
  wrap.append(gauge(air), center);

  const ends = el("div", "gauge-ends");
  ends.setAttribute("aria-hidden", "true");
  ends.append(el("span", null, "0"), el("span", null, "500"));

  const badge = el("p", "badge");
  badge.dataset.g = guidanceKey(air.usAqi);
  badge.append(icon("⚠ "), document.createTextNode(catLabel(air.category)));

  body.append(
    wrap,
    ends,
    badge,
    el("p", "updated", updatedText(air.asOf)),
    el("p", "place", air.place),
    el("p", "fine", t("asof", { src: air.source })),
  );
}

function pollutantCard(p) {
  const card = el("div", "pollutant");
  card.dataset.s = p.status;
  const dot = el("i", "dot");
  dot.setAttribute("aria-hidden", "true");
  const name = el("p", "poll-name");
  name.append(dot, document.createTextNode(p.label));

  const value = el("p", "poll-val");
  value.append(el("b", null, String(p.value)), document.createTextNode(p.unit));

  const spark = svgEl("svg", { class: "spark", viewBox: "0 0 100 28", preserveAspectRatio: "none", "aria-hidden": "true" });
  const points = sparkPoints(p.series);
  if (points)
    spark.appendChild(
      svgEl("polyline", { points, fill: "none", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }),
    );

  card.append(name, value, spark, el("p", "poll-note", p.ratio <= 1 ? t("pollWithin") : t("pollX", { x: p.ratio })));
  return card;
}

function renderPollutants(air) {
  const body = $("poll-body");
  body.textContent = "";
  pollutants(air).forEach((p) => body.appendChild(pollutantCard(p)));
}

function timeTile(kind, symbol, title, subtitle, range) {
  const tile = el("div", `tile ${kind}`);
  const value = el("p", "tile-v");
  value.append(icon(symbol), document.createTextNode(range));
  tile.append(el("p", "tile-t", title), el("p", "tile-s", subtitle), value);
  return tile;
}

function renderTimes(air) {
  const body = $("time-body");
  body.textContent = "";
  const lang = getLang();
  const tiles = el("div", "tiles");
  tiles.append(
    timeTile("best", "☀️", t("bestT"), t("bestSub"), fmtRange(air.cleanestWindow, lang)),
    timeTile("worst", "🚫", t("worstT"), t("worstSub"), fmtRange(air.dirtiestWindow, lang)),
  );
  body.appendChild(tiles);
}

function renderHealth(air) {
  const body = $("health-body");
  body.textContent = "";
  const set = tipSet(air.usAqi);
  const list = el("ul", "tips");
  for (let n = 1; n <= TIPS_PER_SET; n++) {
    const item = el("li");
    const tick = el("span", "tick", "✓");
    tick.setAttribute("aria-hidden", "true");
    item.append(tick, el("span", null, t(`tip${set}${n}`)));
    list.appendChild(item);
  }
  const more = el("a", "btn", t("learnMore"));
  more.href = "#learn";
  body.append(list, more);
}

function householdPills(household) {
  const list = el("ul", "people");
  household.forEach((member) => {
    const [emoji, key] = HOUSEHOLD[member] || [];
    if (!key) return;
    const item = el("li");
    item.append(icon(`${emoji} `), document.createTextNode(t(key)));
    list.appendChild(item);
  });
  return list;
}

function renderHousehold(air, household) {
  const body = $("house-body");
  body.textContent = "";
  const guide = el("div", "guide");
  guide.appendChild(el("p", null, t(guidanceKey(air.usAqi))));
  if (hasSensitive(household) && air.usAqi > 100) guide.appendChild(el("p", null, t("gSens")));
  const planLink = el("a", "btn", t("go"));
  planLink.href = "#planner";
  body.append(guide, household.length ? householdPills(household) : el("p", "hint", t("houseHint")), planLink);
}

/**
 * Fills every dashboard card, or shows the empty state when there is no live reading.
 * @param {import("./types.js").Air | null} air
 * @param {string[]} [household]  selected household members, used for the personalised card
 */
export function renderAir(air, household = []) {
  const live = Boolean(air && air.usAqi != null);
  $("air").hidden = !live;
  $("air-empty").hidden = live;
  if (!live) return;
  renderAqi(air);
  renderPollutants(air);
  renderTimes(air);
  renderHealth(air);
  renderHousehold(air, household);
  renderChartCard(air);
}
