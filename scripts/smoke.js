// Live smoke test: boots the app and exercises it against the REAL Open-Meteo and AI services.
// Usage: SMOKE_CITY=Delhi npm run smoke   (set GEMINI_API_KEY or ANTHROPIC_API_KEY in .env to test the AI path)
import "dotenv/config";
import { createApp } from "../src/app.js";
import { llmReady } from "../src/llm.js";

const CITY = process.env.SMOKE_CITY || "Delhi";
const MIN_SECTIONS = 4;
const DEVANAGARI = /[\u0900-\u097F]/;

let failures = 0;

/** Prints one PASS, WARN or FAIL line. A soft check that fails is only a warning. */
function report(ok, name, detail = "", soft = false) {
  if (!ok && !soft) failures++;
  console.log(`${ok ? "PASS" : soft ? "WARN" : "FAIL"}  ${name}${detail ? `: ${detail}` : ""}`);
}

/** Runs a call and returns its result with how long it took, e.g. "1.2s". */
async function timed(fn) {
  const start = Date.now();
  const result = await fn();
  return [result, `${((Date.now() - start) / 1000).toFixed(1)}s`];
}

const startServer = async () => {
  const server = createApp({ llmRate: 1000, apiRate: 1000 }).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  return { server, base: `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}` };
};

const postJson = (base, path, body) =>
  fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

async function checkHealth(base) {
  const health = await (await fetch(`${base}/api/health`)).json();
  report(health.ok, "health", `LLM key ${health.llm ? "set" : "not set"}`);
}

async function checkLiveAir(base) {
  const [res, took] = await timed(() => fetch(`${base}/api/aqi?city=${encodeURIComponent(CITY)}`));
  const air = res.ok ? (await res.json()).air : null;
  const detail = air
    ? `${air.place}, US AQI ${air.usAqi}, ${air.hourly?.length} hourly values (${took})`
    : `no data for ${CITY} (network blocked or unknown place)`;
  report(Boolean(air?.usAqi), "live air data", detail, true);
}

async function checkPlan(base) {
  const profile = {
    city: CITY,
    household: ["Young children"],
    commute: "Car",
    cooking: "LPG cooking, no heating",
    mode: "household",
    lang: "en",
  };
  const [res, took] = await timed(() => postJson(base, "/api/plan", profile));
  const data = await res.json();
  const count = data.plan?.sections?.length;
  report(res.ok && count >= MIN_SECTIONS, "plan generation", `${count} sections via ${data.source} (${took})`);
  report(data.source === "ai", "AI path used", llmReady() ? "model answered" : "no API key, rule-based plan served", true);
  return data.plan;
}

async function checkHindi(base) {
  const data = await (await postJson(base, "/api/plan", { city: CITY, lang: "hi", mode: "community" })).json();
  const title = data.plan?.sections?.[0]?.title || "";
  report(DEVANAGARI.test(title), "Hindi plan", title);
}

async function checkFollowUp(base, plan) {
  const [res, took] = await timed(() =>
    postJson(base, "/api/followup", { question: "Which mask should I buy?", plan, profile: { city: CITY, lang: "en" } }),
  );
  const body = await res.json();
  report(res.ok && Boolean(body.answer), "follow-up answer", `${(body.answer || body.error || "").slice(0, 60)} (${took})`);
}

async function main() {
  const { server, base } = await startServer();
  try {
    await checkHealth(base);
    await checkLiveAir(base);
    const plan = await checkPlan(base);
    await checkHindi(base);
    if (llmReady()) await checkFollowUp(base, plan);
  } catch (e) {
    report(false, "unexpected error", e.message);
  }
  server.close();
  console.log(failures ? `\n${failures} check(s) failed` : "\nSmoke test finished with no failures");
  process.exit(failures ? 1 : 0);
}

await main();
