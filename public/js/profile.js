import { $ } from "./dom.js";
import { getLang } from "./i18n.js";

/** The household chips the person has switched on, as the English values the server expects. */
export const selectedHousehold = () =>
  [...document.querySelectorAll('.chip[aria-pressed="true"]')].map((chip) => /** @type {HTMLElement} */ (chip).dataset.v);

/** Reads the form into the profile sent to the server. */
export function readProfile() {
  const mode = /** @type {HTMLInputElement} */ (document.querySelector('input[name="mode"]:checked')).value;
  return {
    city: $("city").value.trim(),
    aqiBand: $("aqiBand").value,
    household: selectedHousehold(),
    commute: $("commute").value,
    home: $("home").value,
    cooking: $("cooking").value,
    budget: $("budget").value,
    notes: $("notes").value.trim(),
    mode,
    lang: getLang(),
  };
}
