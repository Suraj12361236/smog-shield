// Live smoke test: boots the app and exercises it against the REAL Open-Meteo and AI services.
// Usage: SMOKE_CITY=Delhi npm run smoke   (set GEMINI_API_KEY or ANTHROPIC_API_KEY in .env to test the AI path)
import "dotenv/config";
import { createApp } from "../src/app.js";
import { llmReady } from "../src/llm.js";

const city = process.env.SMOKE_CITY || "Delhi";
const server = createApp({ llmRate: 1000, apiRate: 1000 }).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const base = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`;

let failures = 0;
const report = (ok, name, detail = "", soft = false) => {
  if (!ok && !soft) failures++;
  console.log(`${ok ? "PASS" : soft ? "WARN" : "FAIL"}  ${name}${detail ? `: ${detail}` : ""}`);
};
const timed = async (fn) => {
  const t0 = Date.now();
  const r = await fn();
  return [r, ((Date.now() - t0) / 1000).toFixed(1) + "s"];
};
const post = (path, body) =>
  fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

try {
  const h = await (await fetch(`${base}/api/health`)).json();
  report(h.ok, "health", `LLM key ${h.llm ? "set" : "not set"}`);

  const [aqiRes, aqiTime] = await timed(() => fetch(`${base}/api/aqi?city=${encodeURIComponent(city)}`));
  const aqi = aqiRes.ok ? (await aqiRes.json()).air : null;
  report(
    !!aqi?.usAqi,
    "live air data",
    aqi
      ? `${aqi.place}, US AQI ${aqi.usAqi}, ${aqi.hourly?.length} hourly values (${aqiTime})`
      : `no data for ${city} (network blocked or unknown place)`,
    true,
  );

  const [planRes, planTime] = await timed(() =>
    post("/api/plan", {
      city,
      household: ["Young children"],
      commute: "Car",
      cooking: "LPG cooking, no heating",
      mode: "household",
      lang: "en",
    }),
  );
  const plan = await planRes.json();
  report(
    planRes.ok && plan.plan?.sections?.length >= 4,
    "plan generation",
    `${plan.plan?.sections?.length} sections via ${plan.source} (${planTime})`,
  );
  report(plan.source === "ai", "AI path used", llmReady() ? "model answered" : "no API key, rule-based plan served", true);

  const hi = await (await post("/api/plan", { city, lang: "hi", mode: "community" })).json();
  report(/[\u0900-\u097F]/.test(hi.plan?.sections?.[0]?.title || ""), "Hindi plan", hi.plan?.sections?.[0]?.title);

  if (llmReady()) {
    const [fu, fuTime] = await timed(() =>
      post("/api/followup", { question: "Which mask should I buy?", plan: plan.plan, profile: { city, lang: "en" } }),
    );
    const body = await fu.json();
    report(fu.ok && !!body.answer, "follow-up answer", `${(body.answer || body.error || "").slice(0, 60)} (${fuTime})`);
  }
} catch (e) {
  report(false, "unexpected error", e.message);
}
server.close();
console.log(failures ? `\n${failures} check(s) failed` : "\nSmoke test finished with no failures");
process.exit(failures ? 1 : 0);
