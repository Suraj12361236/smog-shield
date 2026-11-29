import { $ } from "./dom.js";
import { t } from "./i18n.js";
import { greetingKey } from "./format.js";

/**
 * Greeting, sub-line, live badge and sidebar city all follow the current reading and language.
 * @param {import("./types.js").AppContext} ctx
 * @param {string} typedCity  what is currently in the search box
 */
export function renderHeader(ctx, typedCity) {
  $("greet").textContent = t(greetingKey(new Date().getHours()));
  const name = ctx.air?.place ? ctx.air.place.split(",")[0] : typedCity;
  $("greet-sub").textContent = name ? t("greetSub", { city: name }) : t("greetNone");
  $("live").hidden = !ctx.air;
  $("side-city").textContent = ctx.air?.place || "";
  $("side-city-wrap").hidden = !ctx.air;
}
