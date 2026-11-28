import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { category, findWindows, getAir, clearAirCaches } from "../src/aqi.js";
import { installFetch, standardRoutes, airFixture } from "./helpers.js";

let mock;
beforeEach(() => clearAirCaches());
afterEach(() => mock?.restore());

test("category boundaries follow the US AQI bands", () => {
  const cases = [
    [0, "Good"],
    [50, "Good"],
    [51, "Moderate"],
    [100, "Moderate"],
    [101, "Unhealthy for sensitive groups"],
    [150, "Unhealthy for sensitive groups"],
    [151, "Unhealthy"],
    [200, "Unhealthy"],
    [201, "Very unhealthy"],
    [300, "Very unhealthy"],
    [301, "Hazardous"],
  ];
  for (const [aqi, label] of cases) assert.equal(category(aqi), label, `AQI ${aqi}`);
  assert.equal(category(null), "Unknown");
});

test("findWindows picks the cleanest and dirtiest two-hour windows", () => {
  const f = airFixture();
  const w = findWindows(f.hourly.time, f.hourly.pm2_5);
  assert.equal(w.best.start, "14:00");
  assert.equal(w.best.end, "16:00");
  assert.equal(w.best.avg, 20);
  assert.equal(w.worst.start, "08:00");
  assert.equal(w.worst.avg, 300);
});

test("findWindows ignores night hours and returns {} when nothing qualifies", () => {
  assert.deepEqual(findWindows(["2026-11-24T22:00", "2026-11-24T23:00"], [10, 10]), {});
});

test("getAir parses current values and the WHO multiple", async () => {
  mock = installFetch(standardRoutes());
  const air = await getAir("Jaipur");
  assert.equal(air.place, "Jaipur, Rajasthan, India");
  assert.equal(air.usAqi, 320);
  assert.equal(air.category, "Hazardous");
  assert.equal(air.pm25xWho, 10);
  assert.equal(air.cleanestWindow.start, "14:00");
});

test("getAir caches geocoding and readings", async () => {
  mock = installFetch(standardRoutes());
  await getAir("Jaipur");
  await getAir("jaipur");
  assert.equal(mock.calls.length, 2, "one geocode call and one air call in total");
});

test("getAir returns null for unknown places and upstream failures", async () => {
  mock = installFetch((u) => (u.includes("geocoding") ? { body: {} } : { status: 500 }));
  assert.equal(await getAir("Nowhereville"), null);
  mock.restore();
  mock = installFetch(standardRoutes({ aqi: false }));
  clearAirCaches();
  assert.equal(await getAir("Jaipur"), null);
});

test("getAir returns the next 24 hours for the chart", async () => {
  mock = installFetch(standardRoutes());
  const air = await getAir("Jaipur");
  assert.equal(air.hourly.length, 24);
  assert.deepEqual(air.hourly[0], { day: "2026-11-24", t: "05:00", pm: 100 });
  assert.equal(air.hourly.find((h) => h.t === "14:00").pm, 20);
});

test("getAir returns all four pollutants with 24-hour series", async () => {
  mock = installFetch(standardRoutes());
  const air = await getAir("Jaipur");
  assert.equal(air.pm10, 210);
  assert.equal(air.no2, 40);
  assert.equal(air.co, 800);
  for (const k of ["pm25", "pm10", "no2", "co"]) assert.equal(air.series[k].length, 24, k);
  assert.equal(air.series.co[0], 800);
  assert.ok(mock.calls.some((u) => u.includes("carbon_monoxide")));
});
