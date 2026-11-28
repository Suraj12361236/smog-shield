import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { makePlan, answer, planPrompt, parseJson } from "../src/llm.js";
import { buildFallback } from "../src/fallback.js";
import { installFetch, standardRoutes, planFixture } from "./helpers.js";

let mock;
const base = { city: "Jaipur", household: [], commute: "Car", cooking: "LPG cooking, no heating", mode: "household", lang: "en" };
beforeEach(() => {
  process.env.GEMINI_API_KEY = "test";
  delete process.env.LLM_PROVIDER;
});
afterEach(() => mock?.restore());

test("parseJson strips markdown fences", () => {
  assert.deepEqual(parseJson('```json\n{"a":1}\n```'), { a: 1 });
});

test("makePlan works with Gemini", async () => {
  mock = installFetch(standardRoutes());
  const plan = await makePlan(base, null);
  assert.equal(plan.sections[0].items[0].action, "Wear an N95 outdoors");
  assert.ok(mock.calls[0].includes("generativelanguage"));
});

test("makePlan works with Anthropic when selected", async () => {
  process.env.LLM_PROVIDER = "anthropic";
  process.env.ANTHROPIC_API_KEY = "test";
  mock = installFetch(standardRoutes());
  await makePlan(base, null);
  assert.ok(mock.calls[0].includes("api.anthropic.com"));
});

test("makePlan rejects non-JSON, bad shapes and upstream errors", async () => {
  mock = installFetch(standardRoutes({ llm: "not json" }));
  await assert.rejects(makePlan(base, null));
  mock.restore();
  mock = installFetch(standardRoutes({ llm: { sections: [] } }));
  await assert.rejects(makePlan(base, null));
  mock.restore();
  mock = installFetch(() => ({ status: 429 }));
  await assert.rejects(makePlan(base, null), /Gemini 429/);
});

test("planPrompt adds the community section and Hindi instruction when asked", () => {
  const p = planPrompt({ ...base, mode: "community", lang: "hi" }, null);
  assert.match(p, /"Community actions"/);
  assert.match(p, /Hindi/);
  assert.doesNotMatch(planPrompt(base, null), /Community actions/);
});

test("answer returns trimmed text and quotes the question as data", async () => {
  mock = installFetch((u, opts) => ({
    body: { candidates: [{ content: { parts: [{ text: "  Use a HEPA purifier.  " }] } }], echo: opts.body },
  }));
  assert.equal(await answer("Which purifier?", { plan: planFixture, profile: base, air: null }), "Use a HEPA purifier.");
});

test("fallback plan: sections, cooking advice and community mode", () => {
  const solid = buildFallback({ ...base, cooking: "Wood / biomass / chulha", household: ["Young children"] }, null);
  assert.deepEqual(
    solid.sections.map((s) => s.title),
    ["Today’s routine", "Indoor air hacks", "Greener swaps", "Watch for"],
  );
  assert.ok(solid.sections[1].items.some((i) => /chimney/.test(i.action)));
  const community = buildFallback({ ...base, mode: "community" }, null);
  assert.ok(community.sections.some((s) => s.title === "Community actions"));
});

test("fallback plan uses the cleanest window when air data exists", () => {
  const air = { place: "Jaipur", usAqi: 320, category: "Hazardous", cleanestWindow: { start: "14:00", end: "16:00" } };
  const plan = buildFallback(base, air);
  assert.match(plan.sections[0].items[0].action, /14:00–16:00/);
  assert.match(plan.summary, /hazardous/);
});

test("fallback plan can be produced in Hindi with the same structure", () => {
  const en = buildFallback({ ...base, mode: "community" }, null);
  const hi = buildFallback({ ...base, mode: "community", lang: "hi" }, null);
  assert.equal(hi.sections.length, en.sections.length);
  hi.sections.forEach((s, i) => {
    assert.match(s.title, /[\u0900-\u097F]/);
    assert.equal(s.items.length, en.sections[i].items.length);
    s.items.forEach((it) => assert.match(it.action, /[\u0900-\u097F]/));
  });
  assert.match(hi.summary, /यह एक सामान्य योजना है/);
});

test("Hindi fallback summary names the place and translates the AQI category", () => {
  const air = { place: "Jaipur", usAqi: 320, category: "Hazardous", cleanestWindow: { start: "14:00", end: "16:00" } };
  const hi = buildFallback({ ...base, lang: "hi" }, air);
  assert.match(hi.summary, /Jaipur में हवा अभी खतरनाक है \(US AQI 320\)/);
  assert.match(hi.sections[0].items[0].action, /14:00–16:00/);
  assert.equal(hi.level, "Hazardous");
});
