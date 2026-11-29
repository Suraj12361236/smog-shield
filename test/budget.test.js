import { test } from "node:test";
import assert from "node:assert/strict";
import { DailyBudget } from "../src/budget.js";

test("DailyBudget stops at the cap and resets on a new UTC day", () => {
  const b = new DailyBudget(2);
  const day1 = new Date("2026-11-24T10:00:00Z");
  assert.equal(b.take(day1), true);
  assert.equal(b.take(day1), true);
  assert.equal(b.take(day1), false);
  assert.equal(b.take(new Date("2026-11-25T00:00:01Z")), true);
});
