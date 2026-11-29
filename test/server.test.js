import { test, before, after, beforeEach, mock as nodeMock } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { clearAirCaches } from "../src/aqi.js";
import { installFetch, standardRoutes, planFixture } from "./helpers.js";

process.env.LOG_LEVEL = "silent"; // keep test output clean; logger tests turn it back on

let server, base, mock;
const post = (path, body) =>
  fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

before(async () => {
  server = createApp({ llmRate: 1000, apiRate: 1000 }).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => {
  mock?.restore();
  clearAirCaches();
  process.env.GEMINI_API_KEY = "test";
  delete process.env.LLM_PROVIDER;
});

test("health reports whether an LLM key is set", async () => {
  assert.equal((await (await fetch(`${base}/api/health`)).json()).llm, true);
  delete process.env.GEMINI_API_KEY;
  assert.equal((await (await fetch(`${base}/api/health`)).json()).llm, false);
});

test("responses carry security headers and no x-powered-by", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.match(r.headers.get("content-security-policy"), /default-src 'self'/);
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal(r.headers.get("x-powered-by"), null);
});

test("GET /api/aqi validates input and returns live data", async () => {
  mock = installFetch(standardRoutes());
  assert.equal((await fetch(`${base}/api/aqi`)).status, 400);
  const r = await fetch(`${base}/api/aqi?city=Jaipur`);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).air.usAqi, 320);
});

test("GET /api/aqi gives a helpful 404 when the place has no data", async () => {
  mock = installFetch(standardRoutes({ aqi: false }));
  const r = await fetch(`${base}/api/aqi?city=Nowhere`);
  assert.equal(r.status, 404);
  assert.match((await r.json()).error, /AQI band/);
});

test("POST /api/plan requires a city", async () => {
  assert.equal((await post("/api/plan", {})).status, 400);
});

test("POST /api/plan returns an AI plan and serves repeats from cache", async () => {
  mock = installFetch(standardRoutes());
  const body = { city: "Jaipur", household: ["Pets"], mode: "household" };
  const a = await (await post("/api/plan", body)).json();
  assert.equal(a.source, "ai");
  assert.equal(a.air.usAqi, 320);
  await post("/api/plan", body);
  assert.equal(mock.calls.filter((u) => u.includes("generativelanguage")).length, 1);
});

test("POST /api/plan falls back to rules when the AI call fails", async () => {
  mock = installFetch((u) => (u.includes("generativelanguage") ? { status: 500 } : standardRoutes()(u)));
  const d = await (await post("/api/plan", { city: "Jaipur", notes: "fails once" })).json();
  assert.equal(d.source, "fallback");
  assert.ok(d.plan.sections.length >= 4);
});

test("POST /api/plan works with no key and no live air data", async () => {
  delete process.env.GEMINI_API_KEY;
  mock = installFetch(standardRoutes({ aqi: false }));
  const d = await (await post("/api/plan", { city: "Jaipur", notes: "nokey" })).json();
  assert.equal(d.source, "fallback");
  assert.equal(d.air, null);
});

test("POST /api/followup validates the question, the key and the plan", async () => {
  assert.equal((await post("/api/followup", {})).status, 400);
  assert.equal((await post("/api/followup", { question: "hi", plan: "nope" })).status, 400);
  delete process.env.GEMINI_API_KEY;
  assert.equal((await post("/api/followup", { question: "hi", plan: planFixture })).status, 503);
});

test("POST /api/followup answers using server-side air data", async () => {
  mock = installFetch((u) =>
    u.includes("generativelanguage")
      ? { body: { candidates: [{ content: { parts: [{ text: "Try a HEPA purifier." }] } }] } }
      : standardRoutes()(u),
  );
  const r = await post("/api/followup", { question: "Which purifier?", plan: planFixture, profile: { city: "Jaipur" }, air: { usAqi: 1 } });
  assert.equal((await r.json()).answer, "Try a HEPA purifier.");
  const llmCall = mock.calls.findIndex((u) => u.includes("generativelanguage"));
  assert.ok(llmCall > -1);
});

test("malformed JSON and unknown API routes return clean errors", async () => {
  const bad = await fetch(`${base}/api/plan`, { method: "POST", headers: { "content-type": "application/json" }, body: "{oops" });
  assert.equal(bad.status, 400);
  assert.equal((await fetch(`${base}/api/nope`)).status, 404);
});

test("the rate limiter blocks bursts", async () => {
  const strict = createApp({ llmRate: 2, apiRate: 1000 }).listen(0, "127.0.0.1");
  await new Promise((r) => strict.once("listening", r));
  const url = `http://127.0.0.1:${strict.address().port}/api/plan`;
  const codes = [];
  for (let i = 0; i < 4; i++)
    codes.push((await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).status);
  strict.close();
  assert.deepEqual(codes, [400, 400, 429, 429]);
});

test("the frontend is served", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Skip to main content/);
});

test("coalesces simultaneous identical plan requests into one AI call", async () => {
  mock = installFetch(async (u) => {
    if (u.includes("generativelanguage")) await new Promise((r) => setTimeout(r, 150));
    return standardRoutes()(u);
  });
  const body = { city: "Jaipur", notes: "coalesce-me" };
  const [a, b] = await Promise.all([post("/api/plan", body), post("/api/plan", body)]);
  assert.equal((await a.json()).source, "ai");
  assert.equal((await b.json()).source, "ai");
  assert.equal(mock.calls.filter((u) => u.includes("generativelanguage")).length, 1);
});

test("the daily AI budget falls back to rule-based plans instead of failing", async () => {
  const capped = createApp({ llmRate: 1000, apiRate: 1000, dailyCap: 1 }).listen(0, "127.0.0.1");
  await new Promise((r) => capped.once("listening", r));
  const url = `http://127.0.0.1:${capped.address().port}`;
  mock = installFetch(standardRoutes());
  const go = async (notes) =>
    (
      await (
        await fetch(`${url}/api/plan`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ city: "Jaipur", notes }),
        })
      ).json()
    ).source;
  assert.equal(await go("first"), "ai");
  assert.equal(await go("second"), "fallback");
  const f = await fetch(`${url}/api/followup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question: "hi", plan: planFixture }),
  });
  assert.equal(f.status, 503);
  capped.close();
});

test("cache and permission headers keep personal plans out of shared caches", async () => {
  mock = installFetch(standardRoutes());
  const plan = await post("/api/plan", { city: "Jaipur", notes: "headers" });
  assert.equal(plan.headers.get("cache-control"), "no-store");
  assert.match(plan.headers.get("permissions-policy"), /geolocation=\(\)/);
  const aqi = await fetch(`${base}/api/aqi?city=Jaipur`);
  assert.equal(aqi.headers.get("cache-control"), "public, max-age=300");
});

test("expected AI-unavailable fallbacks are logged as info; provider failures as errors", async () => {
  process.env.LOG_LEVEL = "";
  const info = nodeMock.method(console, "log", () => {});
  const error = nodeMock.method(console, "error", () => {});
  try {
    delete process.env.GEMINI_API_KEY;
    await post("/api/plan", { city: "Jaipur", notes: "log-expected" });
    assert.equal(info.mock.callCount(), 1);
    assert.match(String(info.mock.calls[0].arguments[0]), /INFO \[plan\] serving fallback plan: no AI key configured/);
    assert.equal(error.mock.callCount(), 0);

    process.env.GEMINI_API_KEY = "test";
    mock = installFetch((u) => (u.includes("generativelanguage") ? { status: 500 } : standardRoutes()(u)));
    await post("/api/plan", { city: "Jaipur", notes: "log-unexpected" });
    assert.equal(error.mock.callCount(), 1);
    assert.match(String(error.mock.calls[0].arguments[0]), /ERROR \[plan\] serving fallback plan: Gemini 500/);
  } finally {
    info.mock.restore();
    error.mock.restore();
    process.env.LOG_LEVEL = "silent";
  }
});
