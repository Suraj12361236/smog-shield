import { test } from "node:test";
import assert from "node:assert/strict";
import { pinPercent, markWindows, barHeights, pollutants, sparkPoints, windowText } from "../public/js/air-metrics.js";

test("pinPercent clamps to the 0–500 scale", () => {
  assert.equal(pinPercent(250), 50);
  assert.equal(pinPercent(900), 100);
  assert.equal(pinPercent(-5), 0);
  assert.equal(pinPercent("x"), 0);
});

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

test("windowText shows a 24-hour range or a dash", () => {
  assert.equal(windowText({ start: "14:00", end: "16:00" }), "14:00–16:00");
  assert.equal(windowText(null), "–");
});
