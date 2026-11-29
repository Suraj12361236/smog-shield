import { svgEl } from "./svg.js";
import { t, catLabel } from "./i18n.js";
import { pinPercent } from "./air-metrics.js";

const ARC = { cx: 120, cy: 120, radius: 100 };
const GRADIENT_STOPS = [
  ["0", "#3ddc84"],
  [".2", "#f2d541"],
  [".4", "#ff9a3c"],
  [".6", "#ff5a5f"],
  [".8", "#b36bff"],
  ["1", "#e63977"],
];

function gradient() {
  const defs = svgEl("defs");
  const grad = svgEl("linearGradient", { id: "aqiGrad", x1: 0, y1: 0, x2: 1, y2: 0 });
  GRADIENT_STOPS.forEach(([offset, color]) => grad.appendChild(svgEl("stop", { offset, "stop-color": color })));
  defs.appendChild(grad);
  return defs;
}

/**
 * Semicircular AQI gauge: a gradient arc from 0 to 500 with a marker at today's value.
 * @param {import("./types.js").Air} air
 */
export function gauge(air) {
  const svg = svgEl("svg", { viewBox: "0 0 240 132", class: "scale", role: "img" });
  svg.setAttribute("aria-label", t("scaleAria", { n: air.usAqi, cat: catLabel(air.category) }));
  svg.appendChild(gradient());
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
    svgEl("circle", {
      class: "marker",
      cx: (ARC.cx + ARC.radius * Math.cos(angle)).toFixed(1),
      cy: (ARC.cy - ARC.radius * Math.sin(angle)).toFixed(1),
      r: 10,
    }),
  );
  return svg;
}
