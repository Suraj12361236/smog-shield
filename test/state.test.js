import { test } from "node:test";
import assert from "node:assert/strict";
import { getState, setAir, setPlanResult } from "../public/js/state.js";
import { planFixture } from "./helpers.js";

test("state starts empty", () => {
  const state = getState();
  assert.deepEqual([state.plan, state.profile, state.air, state.source], [null, null, null, "ai"]);
});

test("setAir records and clears the live reading", () => {
  setAir({ place: "Jaipur", usAqi: 120 });
  assert.equal(getState().air.place, "Jaipur");
  setAir(null);
  assert.equal(getState().air, null);
});

test("setPlanResult stores the plan with the reading, profile and source it came from", () => {
  const air = { place: "Delhi", usAqi: 300 };
  setPlanResult({ plan: planFixture, profile: { city: "Delhi" }, air, source: "fallback" });
  const state = getState();
  assert.equal(state.plan, planFixture);
  assert.equal(state.profile.city, "Delhi");
  assert.equal(state.air, air);
  assert.equal(state.source, "fallback");
});
