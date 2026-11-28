import { test } from "node:test";
import assert from "node:assert/strict";
import { normalisePlan } from "../src/plan.js";
import { readProfile } from "../src/validate.js";
import { TtlCache } from "../src/cache.js";
import { planFixture } from "./helpers.js";

test("normalisePlan keeps a valid plan", () => {
  const p = normalisePlan(planFixture);
  assert.equal(p.sections[0].items[0].impactLevel, "large");
});

test("normalisePlan defaults bad impact levels and truncates long text", () => {
  const p = normalisePlan({ sections: [{ title: "T", items: [{ action: "x".repeat(900), impactLevel: "huge" }] }] });
  assert.equal(p.sections[0].items[0].action.length, 300);
  assert.equal(p.sections[0].items[0].impactLevel, "moderate");
});

test("normalisePlan rejects malformed or empty plans", () => {
  for (const bad of [null, "x", {}, { sections: "no" }, { sections: [] }, { sections: [{ items: [{ why: "no action" }] }] }]) {
    assert.throws(() => normalisePlan(bad));
  }
});

test("normalisePlan limits sections and items", () => {
  const items = Array.from({ length: 20 }, (_, i) => ({ action: `a${i}` }));
  const p = normalisePlan({ sections: Array.from({ length: 12 }, () => ({ title: "s", items })) });
  assert.equal(p.sections.length, 6);
  assert.equal(p.sections[0].items.length, 6);
});

test("readProfile strips control characters, caps lengths and filters household values", () => {
  const p = readProfile({
    city: "  Delhi\u0000\n ",
    notes: "n".repeat(900),
    household: ["Pets", "Pets", "<script>"],
    mode: "hax",
    lang: "fr",
  });
  assert.equal(p.city, "Delhi");
  assert.equal(p.notes.length, 400);
  assert.deepEqual(p.household, ["Pets"]);
  assert.equal(p.mode, "household");
  assert.equal(p.lang, "en");
});

test("readProfile survives non-object input", () => {
  assert.equal(readProfile(null).city, "");
  assert.equal(readProfile("text").city, "");
});

test("TtlCache expires entries and evicts the oldest at capacity", async () => {
  const c = new TtlCache({ ttlMs: 20, max: 2 });
  c.set("a", 1);
  c.set("b", 2);
  c.set("c", 3);
  assert.equal(c.get("a"), undefined);
  assert.equal(c.get("c"), 3);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(c.get("c"), undefined);
});
