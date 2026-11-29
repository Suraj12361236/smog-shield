import { test } from "node:test";
import assert from "node:assert/strict";
import { itemKey, tallyCounts, planToText, planToShareText } from "../public/js/plan-model.js";
import { planFixture } from "./helpers.js";

test("tallyCounts counts chosen actions and the large-impact ones", () => {
  const key = itemKey(planFixture.sections[0].items[0].action);
  assert.deepEqual(tallyCounts(planFixture, {}), { n: 0, large: 0 });
  assert.deepEqual(tallyCounts(planFixture, { [key]: 1 }), { n: 1, large: 1 });
});

test("planToText includes the AQI headline and every action", () => {
  const text = planToText(planFixture, { place: "Jaipur", usAqi: 320, category: "Hazardous" });
  assert.match(text, /Jaipur: US AQI 320/);
  assert.match(text, /Wear an N95 outdoors/);
  assert.match(text, /Why it works: It filters/);
});

test("itemKey trims long actions so storage keys stay short", () => {
  assert.equal(itemKey("x".repeat(200)).length, 60);
  assert.equal(itemKey("Wear an N95"), "Wear an N95");
});

const labels = { top: "Top actions today:", disclaimer: "General guidance, not medical advice." };
const item = (action, impactLevel) => ({ action, why: "w", impact: "i", impactLevel });
const sharePlan = {
  summary: "s",
  level: "l",
  sections: [
    { title: "A", icon: "", items: [item("small one", "small"), item("large one", "large"), item("large two", "large")] },
    { title: "B", icon: "", items: [item("moderate one", "moderate"), item("large three", "large")] },
    { title: "Watch for", icon: "", items: [item("Coughing or wheezing", "large")] },
  ],
};

test("planToShareText lists the three most important actions, large impact first", () => {
  const text = planToShareText(sharePlan, { place: "Jaipur", usAqi: 320, category: "Hazardous" }, labels);
  assert.equal(
    text,
    "Smog Shield, Jaipur: US AQI 320 (Hazardous)\nTop actions today:\n1. large one\n2. large two\n3. large three\nGeneral guidance, not medical advice.",
  );
});

test("planToShareText leaves out the warning-signs section and never includes a link", () => {
  const text = planToShareText(sharePlan, null, labels);
  assert.doesNotMatch(text, /Coughing/);
  assert.doesNotMatch(text, /https?:/);
  assert.match(text, /^Smog Shield\n/);
});

test("planToShareText copes with a plan that has a single section", () => {
  const one = { summary: "", level: "", sections: [{ title: "Only", icon: "", items: [item("do this", "large")] }] };
  assert.match(planToShareText(one, null, labels), /1\. do this/);
});
