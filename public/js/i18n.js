import { strings as en } from "./locales/en.js";
import { strings as hi, categories as hiCategories } from "./locales/hi.js";

const STRINGS = { en, hi };
const STORAGE_KEY = "ss_lang";

/** @returns {"en" | "hi"} the saved language, else Hindi for Hindi browsers, else English */
function initialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "hi") return saved;
  } catch {
    /* storage may be blocked */
  }
  return (navigator.language || "").toLowerCase().startsWith("hi") ? "hi" : "en";
}

/** @type {"en" | "hi"} */
let lang = initialLang();

/** @returns {"en" | "hi"} the current interface language */
export const getLang = () => lang;

/**
 * Looks up a UI string and fills `{name}` placeholders. Falls back to English, then to the key itself.
 * @param {string} key
 * @param {Record<string, string | number>} [vars]
 */
export function t(key, vars = {}) {
  let s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

/** Display name for an AQI category in the current language. */
export const catLabel = (category) => (lang === "hi" ? hiCategories[category] || category : category);

/** Translates everything marked with data-i18n, data-i18n-ph or data-i18n-aria, and updates the page language. */
export function applyStatic() {
  document.documentElement.lang = lang;
  document.title = t("title");
  document.querySelectorAll("[data-i18n]").forEach((n) => (n.textContent = t(/** @type {HTMLElement} */ (n).dataset.i18n)));
  document
    .querySelectorAll("[data-i18n-aria]")
    .forEach((n) => n.setAttribute("aria-label", t(/** @type {HTMLElement} */ (n).dataset.i18nAria)));
  document.querySelectorAll("[data-i18n-ph]").forEach((n) => {
    const input = /** @type {HTMLInputElement} */ (n);
    input.placeholder = t(input.dataset.i18nPh);
  });
  const btn = document.getElementById("lang");
  btn.textContent = t("langBtn");
  btn.lang = lang === "hi" ? "en" : "hi";
}

/** @param {"en" | "hi"} next */
export function setLang(next) {
  lang = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* ignore */
  }
  applyStatic();
}
