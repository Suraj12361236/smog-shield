import { test } from "node:test";
import assert from "node:assert/strict";
import { fmtClock, fmtRange, greetingKey } from "../public/js/format.js";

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

test("greetingKey follows the time of day", () => {
  assert.deepEqual([0, 11, 12, 16, 17, 23].map(greetingKey), ["greetM", "greetM", "greetA", "greetA", "greetE", "greetE"]);
});
