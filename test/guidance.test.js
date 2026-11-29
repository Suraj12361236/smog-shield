import { test } from "node:test";
import assert from "node:assert/strict";
import { guidanceKey, hasSensitive, tipSet } from "../public/js/guidance.js";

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

test("tipSet picks the low, middle or high tip set", () => {
  assert.deepEqual([40, 90, 140, 190, 250, 400].map(tipSet), ["L", "L", "M", "M", "H", "H"]);
  assert.equal(tipSet(null), null);
});
