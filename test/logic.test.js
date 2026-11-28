import { test } from "node:test";
import assert from "node:assert/strict";
import { itemKey, pinPercent, tallyCounts, planToText } from "../public/js/logic.js";
import { planFixture } from "./helpers.js";

test("pinPercent clamps to the 0–500 scale", () => {
  assert.equal(pinPercent(250), 50);
  assert.equal(pinPercent(900), 100);
  assert.equal(pinPercent(-5), 0);
  assert.equal(pinPercent("x"), 0);
});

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

import { guidanceKey, hasSensitive } from "../public/js/logic.js";
import { DailyBudget } from "../src/budget.js";

test("guidanceKey maps AQI to the standard health bands", () => {
  const cases = [
    [0, "g0"],
    [50, "g0"],
    [51, "g1"],
    [100, "g1"],
    [101, "g2"],
    [150, "g2"],
    [151, "g3"],
    [200, "g3"],
    [201, "g4"],
    [300, "g4"],
    [301, "g5"],
    [999, "g5"],
  ];
  for (const [aqi, key] of cases) assert.equal(guidanceKey(aqi), key, `AQI ${aqi}`);
  assert.equal(guidanceKey(null), null);
  assert.equal(guidanceKey("abc"), null);
});

test("hasSensitive flags children, older adults, pregnancy and respiratory conditions but not pets", () => {
  assert.equal(hasSensitive(["Pets"]), false);
  assert.equal(hasSensitive(["Pets", "Older adults"]), true);
  assert.equal(hasSensitive(), false);
});

test("DailyBudget stops at the cap and resets on a new UTC day", () => {
  const b = new DailyBudget(2);
  const day1 = new Date("2026-11-24T10:00:00Z");
  assert.equal(b.take(day1), true);
  assert.equal(b.take(day1), true);
  assert.equal(b.take(day1), false);
  assert.equal(b.take(new Date("2026-11-25T00:00:01Z")), true);
});

import { markWindows, barHeights } from "../public/js/logic.js";

test("markWindows tags the two hours of each window and leaves the rest alone", () => {
  const hourly = [8, 9, 10, 14, 15, 16].map((h) => ({ day: "2026-11-24", t: `${String(h).padStart(2, "0")}:00`, pm: 100 }));
  const marked = markWindows(hourly, { day: "2026-11-24", start: "14:00" }, { day: "2026-11-24", start: "08:00" });
  assert.deepEqual(
    marked.map((h) => h.kind),
    ["worst", "worst", "", "best", "best", ""],
  );
  assert.deepEqual(markWindows([], null, null), []);
  assert.equal(markWindows([{ day: "2026-11-25", t: "14:00", pm: 1 }], { day: "2026-11-24", start: "14:00" }, null)[0].kind, "");
});

test("barHeights scales to the tallest value with a visible floor and tolerates gaps", () => {
  assert.deepEqual(barHeights([{ pm: 300 }, { pm: 150 }, { pm: 0 }, { pm: null }]), [100, 50, 4, 0]);
  assert.deepEqual(barHeights([]), []);
});

import { pollutants, sparkPoints, fmtClock, fmtRange, tipSet, greetingKey } from "../public/js/logic.js";

test("pollutants compares readings with WHO guidelines and converts CO to mg/m³", () => {
  const list = pollutants({ pm25: 150, pm10: 40, no2: 30, co: 800, series: { pm25: [1, 2] } });
  assert.deepEqual(
    list.map((p) => [p.id, p.value, p.unit, p.status]),
    [
      ["pm25", 150, "µg/m³", "bad"],
      ["pm10", 40, "µg/m³", "ok"],
      ["no2", 30, "µg/m³", "warn"],
      ["co", 0.8, "mg/m³", "ok"],
    ],
  );
  assert.equal(list[0].ratio, 10);
  assert.deepEqual(list[0].series, [1, 2]);
  assert.deepEqual(list[1].series, []);
});

test("pollutants skips readings that are missing", () => {
  assert.deepEqual(
    pollutants({ pm25: 20, pm10: null }).map((p) => p.id),
    ["pm25"],
  );
});

test("sparkPoints scales values into the box and leaves gaps for nulls", () => {
  assert.equal(sparkPoints([1]), "");
  assert.equal(sparkPoints([null, null]), "");
  const pts = sparkPoints([0, 10], 100, 28).split(" ");
  assert.equal(pts[0], "0.0,26.0");
  assert.equal(pts[1], "100.0,2.0");
  assert.equal(sparkPoints([5, null, 5]).split(" ").length, 2);
});

test("fmtClock and fmtRange format English times in 12-hour style and keep 24-hour for Hindi", () => {
  assert.equal(fmtClock("00:00"), "12 AM");
  assert.equal(fmtClock("07:00"), "7 AM");
  assert.equal(fmtClock("12:00"), "12 PM");
  assert.equal(fmtClock("14:30"), "2:30 PM");
  assert.equal(fmtClock("14:00", "hi"), "14:00");
  assert.equal(fmtRange({ start: "14:00", end: "16:00" }), "2 PM – 4 PM");
  assert.equal(fmtRange({ start: "14:00", end: "16:00" }, "hi"), "14:00 – 16:00");
  assert.equal(fmtRange(null), "–");
});

test("tipSet and greetingKey choose the right copy", () => {
  assert.deepEqual([40, 90, 140, 190, 250, 400].map(tipSet), ["L", "L", "M", "M", "H", "H"]);
  assert.equal(tipSet(null), null);
  assert.deepEqual([0, 11, 12, 16, 17, 23].map(greetingKey), ["greetM", "greetM", "greetA", "greetA", "greetE", "greetE"]);
});

import { windowText } from "../public/js/logic.js";

test("windowText shows a 24-hour range or a dash", () => {
  assert.equal(windowText({ start: "14:00", end: "16:00" }), "14:00–16:00");
  assert.equal(windowText(null), "–");
});
