import { $, el } from "./dom.js";
import { t, catLabel, getLang } from "./i18n.js";
import {
  pinPercent,
  guidanceKey,
  hasSensitive,
  markWindows,
  barHeights,
  pollutants,
  sparkPoints,
  fmtClock,
  fmtRange,
  tipSet,
} from "./logic.js";

const SVG = "http://www.w3.org/2000/svg";
const span = (w) => (w ? `${w.start}–${w.end}` : "–");
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG, tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, String(v)));
  return n;
};
const HOUSEHOLD = {
  "Young children": ["👶", "kids"],
  "Older adults": ["🧓", "elders"],
  Pregnancy: ["🤰", "preg"],
  "Asthma / heart / lung condition": ["🫁", "resp"],
  Pets: ["🐾", "pets"],
};

/** Semicircular AQI gauge: a gradient arc from 0 to 500 with a marker at today's value. */
function gauge(air) {
  const svg = svgEl("svg", { viewBox: "0 0 240 132", class: "scale", role: "img" });
  svg.setAttribute("aria-label", t("scaleAria", { n: air.usAqi, cat: catLabel(air.category) }));
  const defs = svgEl("defs");
  const grad = svgEl("linearGradient", { id: "aqiGrad", x1: 0, y1: 0, x2: 1, y2: 0 });
  [
    ["0", "#3ddc84"],
    [".2", "#f2d541"],
    [".4", "#ff9a3c"],
    [".6", "#ff5a5f"],
    [".8", "#b36bff"],
    ["1", "#e63977"],
  ].forEach(([o, c]) => grad.appendChild(svgEl("stop", { offset: o, "stop-color": c })));
  defs.appendChild(grad);
  svg.appendChild(defs);
  svg.appendChild(
    svgEl("path", {
      class: "arc",
      d: "M20 120A100 100 0 0 1 220 120",
      fill: "none",
      stroke: "url(#aqiGrad)",
      "stroke-width": 16,
      "stroke-linecap": "round",
    }),
  );
  const angle = Math.PI * (1 - pinPercent(air.usAqi) / 100);
  svg.appendChild(
    svgEl("circle", { class: "marker", cx: (120 + 100 * Math.cos(angle)).toFixed(1), cy: (120 - 100 * Math.sin(angle)).toFixed(1), r: 10 }),
  );
  return svg;
}

function updatedText(asOf) {
  if (!asOf) return "";
  const [d, time] = asOf.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const date = new Date(y, m - 1, day).toLocaleDateString(getLang() === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short" });
  return t("updated", { time: fmtClock(time.slice(0, 5), getLang()), date });
}

function renderAqi(air) {
  const body = $("aqi-body");
  body.textContent = "";
  const wrap = el("div", "gauge");
  wrap.appendChild(gauge(air));
  const center = el("div", "gauge-center");
  center.appendChild(el("p", "big", String(air.usAqi)));
  wrap.appendChild(center);
  const ends = el("div", "gauge-ends");
  ends.setAttribute("aria-hidden", "true");
  ends.append(el("span", null, "0"), el("span", null, "500"));
  const badge = el("p", "badge");
  badge.dataset.g = guidanceKey(air.usAqi);
  const icon = el("span", null, "⚠ ");
  icon.setAttribute("aria-hidden", "true");
  badge.append(icon, document.createTextNode(catLabel(air.category)));
  body.append(
    wrap,
    ends,
    badge,
    el("p", "updated", updatedText(air.asOf)),
    el("p", "place", air.place),
    el("p", "fine", t("asof", { src: air.source })),
  );
}

function renderPollutants(air) {
  const body = $("poll-body");
  body.textContent = "";
  pollutants(air).forEach((p) => {
    const card = el("div", "pollutant");
    card.dataset.s = p.status;
    const name = el("p", "poll-name");
    const dot = el("i", "dot");
    dot.setAttribute("aria-hidden", "true");
    name.append(dot, document.createTextNode(p.label));
    const val = el("p", "poll-val");
    val.append(el("b", null, String(p.value)), document.createTextNode(p.unit));
    const spark = svgEl("svg", { class: "spark", viewBox: "0 0 100 28", preserveAspectRatio: "none", "aria-hidden": "true" });
    const pts = sparkPoints(p.series);
    if (pts)
      spark.appendChild(
        svgEl("polyline", { points: pts, fill: "none", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      );
    card.append(name, val, spark, el("p", "poll-note", p.ratio <= 1 ? t("pollWithin") : t("pollX", { x: p.ratio })));
    body.appendChild(card);
  });
}

function renderTimes(air) {
  const body = $("time-body");
  body.textContent = "";
  const tile = (cls, icon, title, sub, range) => {
    const d = el("div", `tile ${cls}`);
    const v = el("p", "tile-v");
    const i = el("span", null, icon);
    i.setAttribute("aria-hidden", "true");
    v.append(i, document.createTextNode(range));
    d.append(el("p", "tile-t", title), el("p", "tile-s", sub), v);
    return d;
  };
  const tiles = el("div", "tiles");
  tiles.append(
    tile("best", "☀️", t("bestT"), t("bestSub"), fmtRange(air.cleanestWindow, getLang())),
    tile("worst", "🚫", t("worstT"), t("worstSub"), fmtRange(air.dirtiestWindow, getLang())),
  );
  body.appendChild(tiles);
}

function renderHealth(air) {
  const body = $("health-body");
  body.textContent = "";
  const set = tipSet(air.usAqi);
  const ul = el("ul", "tips");
  [1, 2, 3].forEach((n) => {
    const li = el("li");
    const tick = el("span", "tick", "✓");
    tick.setAttribute("aria-hidden", "true");
    li.append(tick, el("span", null, t(`tip${set}${n}`)));
    ul.appendChild(li);
  });
  const more = el("a", "btn", t("learnMore"));
  more.href = "#learn";
  body.append(ul, more);
}

function renderHousehold(air, household) {
  const body = $("house-body");
  body.textContent = "";
  const guide = el("div", "guide");
  guide.appendChild(el("p", null, t(guidanceKey(air.usAqi))));
  if (hasSensitive(household) && air.usAqi > 100) guide.appendChild(el("p", null, t("gSens")));
  body.appendChild(guide);
  if (household.length) {
    const ul = el("ul", "people");
    household.forEach((w) => {
      const [emoji, key] = HOUSEHOLD[w] || ["", ""];
      if (!key) return;
      const li = el("li");
      const e = el("span", null, `${emoji} `);
      e.setAttribute("aria-hidden", "true");
      li.append(e, document.createTextNode(t(key)));
      ul.appendChild(li);
    });
    body.appendChild(ul);
  } else {
    body.appendChild(el("p", "hint", t("houseHint")));
  }
  const go = el("a", "btn", t("go"));
  go.href = "#planner";
  body.appendChild(go);
}

/** Bar chart of the next 24 hours of PM2.5 with a text alternative and a data table. */
function renderChart(air) {
  const hours = markWindows(air.hourly, air.cleanestWindow, air.dirtiestWindow);
  const heights = barHeights(hours);
  const wrap = el("div", "chart");
  const svg = svgEl("svg", { viewBox: `0 0 ${hours.length * 10} 60`, role: "img" });
  svg.setAttribute("aria-label", t("chartAria", { best: span(air.cleanestWindow), worst: span(air.dirtiestWindow) }));
  hours.forEach((h, i) => {
    const ht = (heights[i] / 100) * 58;
    svg.appendChild(svgEl("rect", { x: i * 10 + 1, y: 60 - ht, width: 8, height: ht, rx: 1, class: `bar ${h.kind}`.trim() }));
  });
  wrap.appendChild(svg);

  const ticks = el("div", "ticks");
  ticks.setAttribute("aria-hidden", "true");
  [0, 6, 12, 18, hours.length - 1].forEach((i) => ticks.appendChild(el("span", null, hours[i].t)));
  wrap.appendChild(ticks);

  const legend = el("p", "legend");
  const key = (cls, text) => {
    const k = el("span", "key");
    k.appendChild(el("i", cls));
    k.appendChild(document.createTextNode(text));
    return k;
  };
  legend.append(key("best", `${t("cleanest")}: ${span(air.cleanestWindow)}`), key("worst", `${t("worst")}: ${span(air.dirtiestWindow)}`));
  wrap.appendChild(legend);

  const details = el("details", "table-alt");
  details.appendChild(el("summary", null, t("tableToggle")));
  const table = el("table");
  const head = el("tr");
  [t("thTime"), t("thPm")].forEach((h) => {
    const th = el("th", null, h);
    th.scope = "col";
    head.appendChild(th);
  });
  table.appendChild(el("thead")).appendChild(head);
  const tbody = el("tbody");
  hours.forEach((h) => {
    const tr = el("tr");
    tr.append(el("td", null, h.t), el("td", null, h.pm == null ? "–" : String(h.pm)));
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  details.appendChild(table);
  wrap.appendChild(details);
  return wrap;
}

function renderChartCard(air) {
  const card = $("card-chart");
  const show = air.hourly?.length > 6;
  card.hidden = !show;
  $("chart-body").textContent = "";
  if (show) $("chart-body").appendChild(renderChart(air));
}

/** Fills every dashboard card, or shows the empty state when there is no live reading. */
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
