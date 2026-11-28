// Guards against translation drift: missing keys, mismatched placeholders, and keys used in code but never defined.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { strings as en } from "../public/js/locales/en.js";
import { strings as hi, categories } from "../public/js/locales/hi.js";
import enFallback from "../src/locales/fallback.en.js";
import hiFallback from "../src/locales/fallback.hi.js";
import { buildFallback } from "../src/fallback.js";
import { category } from "../src/aqi.js";

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");
const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test("English and Hindi UI strings define exactly the same keys", () => {
  assert.deepEqual(Object.keys(hi).sort(), Object.keys(en).sort());
});

test("no UI string is empty and placeholders match between languages", () => {
  for (const key of Object.keys(en)) {
    assert.ok(en[key].trim(), `en.${key} is empty`);
    assert.ok(hi[key].trim(), `hi.${key} is empty`);
    assert.deepEqual(placeholders(hi[key]), placeholders(en[key]), `placeholders differ for ${key}`);
  }
});

test("every key used in index.html exists in both languages", () => {
  const html = read("../public/index.html");
  const keys = [...html.matchAll(/data-i18n(?:-ph|-aria)?="(\w+)"/g)].map((m) => m[1]);
  assert.ok(keys.length > 40);
  for (const key of keys) {
    assert.ok(key in en, `en is missing ${key}`);
    assert.ok(key in hi, `hi is missing ${key}`);
  }
});

test("every literal t(...) key used in the frontend code exists in both languages", () => {
  const files = fs.readdirSync(new URL("../public/js/", import.meta.url)).filter((f) => f.endsWith(".js"));
  const used = new Set();
  for (const file of files) for (const m of read(`../public/js/${file}`).matchAll(/\bt\("(\w+)"/g)) used.add(m[1]);
  assert.ok(used.size > 30);
  for (const key of used) {
    assert.ok(key in en, `en is missing ${key}`);
    assert.ok(key in hi, `hi is missing ${key}`);
  }
});

test("dynamic key families are fully defined (health tips, greetings)", () => {
  for (const set of ["L", "M", "H"]) for (const n of [1, 2, 3]) assert.ok(`tip${set}${n}` in en && `tip${set}${n}` in hi);
  for (const key of ["greetM", "greetA", "greetE", "g0", "g1", "g2", "g3", "g4", "g5"]) assert.ok(key in en && key in hi, key);
});

test("Hindi names exist for every AQI category the server can return", () => {
  for (const aqi of [0, 75, 125, 175, 250, 400]) assert.ok(categories[category(aqi)], `no Hindi name for ${category(aqi)}`);
});

test("fallback locales define the same titles and items", () => {
  assert.deepEqual(Object.keys(hiFallback.titles).sort(), Object.keys(enFallback.titles).sort());
  assert.deepEqual(Object.keys(hiFallback.items).sort(), Object.keys(enFallback.items).sort());
  for (const [id, item] of Object.entries(enFallback.items)) {
    assert.deepEqual(Object.keys(hiFallback.items[id]).sort(), Object.keys(item).sort(), `fields differ for ${id}`);
    assert.equal(typeof hiFallback.items[id].action, typeof item.action, `action type differs for ${id}`);
  }
});

const product = (...lists) => lists.reduce((acc, list) => acc.flatMap((prefix) => list.map((x) => [...prefix, x])), [[]]);

function assertCompletePlan(plan, label) {
  const levels = ["small", "moderate", "large"];
  assert.ok(plan.summary && plan.sections.length >= 4, label);
  const items = plan.sections.flatMap((section) => {
    assert.ok(section.title && section.icon, label);
    return section.items;
  });
  for (const item of items) {
    assert.ok(item.action && item.why && item.impact, `${label}: incomplete item`);
    assert.ok(levels.includes(item.impactLevel), label);
    assert.ok(!/undefined|\[object/.test(item.action), label);
  }
}

test("every combination of profile choices yields a complete fallback plan in both languages", () => {
  const air = { place: "Jaipur", usAqi: 200, category: "Unhealthy", cleanestWindow: { start: "14:00", end: "16:00" } };
  const combos = product(
    ["en", "hi"],
    ["household", "community"],
    [[], ["Young children"]],
    ["LPG cooking, no heating", "Wood / biomass / chulha"],
    ["Car", "Walk / cycle"],
    [null, air],
  );
  assert.equal(combos.length, 64);
  for (const [lang, mode, household, cooking, commute, withAir] of combos) {
    assertCompletePlan(buildFallback({ lang, mode, household, cooking, commute }, withAir), `${lang}/${mode}/${cooking}/${commute}`);
  }
});
