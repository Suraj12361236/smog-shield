import { $, el } from "./dom.js";
import { svgEl } from "./svg.js";
import { t } from "./i18n.js";
import { markWindows, barHeights, windowText } from "./air-metrics.js";

const BAR = { slot: 10, width: 8, height: 60, maxBar: 58 };
const TICK_HOURS = [0, 6, 12, 18];
const MIN_HOURS_TO_DRAW = 6;

function bars(hours, heights) {
  const svg = svgEl("svg", { viewBox: `0 0 ${hours.length * BAR.slot} ${BAR.height}`, role: "img" });
  hours.forEach((h, i) => {
    const ht = (heights[i] / 100) * BAR.maxBar;
    svg.appendChild(
      svgEl("rect", { x: i * BAR.slot + 1, y: BAR.height - ht, width: BAR.width, height: ht, rx: 1, class: `bar ${h.kind}`.trim() }),
    );
  });
  return svg;
}

function ticks(hours) {
  const row = el("div", "ticks");
  row.setAttribute("aria-hidden", "true");
  [...TICK_HOURS, hours.length - 1].forEach((i) => row.appendChild(el("span", null, hours[i].t)));
  return row;
}

function legend(air) {
  const item = (cls, text) => {
    const key = el("span", "key");
    key.append(el("i", cls), document.createTextNode(text));
    return key;
  };
  const row = el("p", "legend");
  row.append(
    item("best", `${t("cleanest")}: ${windowText(air.cleanestWindow)}`),
    item("worst", `${t("worst")}: ${windowText(air.dirtiestWindow)}`),
  );
  return row;
}

/** A plain data table so the chart's numbers are available without seeing it. */
function dataTable(hours) {
  const details = el("details", "table-alt");
  details.appendChild(el("summary", null, t("tableToggle")));
  const table = el("table");
  const head = el("tr");
  [t("thTime"), t("thPm")].forEach((label) => {
    const th = el("th", null, label);
    th.scope = "col";
    head.appendChild(th);
  });
  table.appendChild(el("thead")).appendChild(head);
  const body = el("tbody");
  hours.forEach((h) => {
    const row = el("tr");
    row.append(el("td", null, h.t), el("td", null, h.pm == null ? "–" : String(h.pm)));
    body.appendChild(row);
  });
  table.appendChild(body);
  details.appendChild(table);
  return details;
}

/** Bar chart of the next 24 hours of PM2.5 with a text alternative, a legend and a data table. */
function renderChart(air) {
  const hours = markWindows(air.hourly, air.cleanestWindow, air.dirtiestWindow);
  const wrap = el("div", "chart");
  const svg = bars(hours, barHeights(hours));
  svg.setAttribute("aria-label", t("chartAria", { best: windowText(air.cleanestWindow), worst: windowText(air.dirtiestWindow) }));
  wrap.append(svg, ticks(hours), legend(air), dataTable(hours));
  return wrap;
}

/** Fills the chart card, or hides it when there is too little data to draw. */
export function renderChartCard(air) {
  const show = air.hourly?.length > MIN_HOURS_TO_DRAW;
  $("card-chart").hidden = !show;
  $("chart-body").textContent = "";
  if (show) $("chart-body").appendChild(renderChart(air));
}
