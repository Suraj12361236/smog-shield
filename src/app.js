import express from "express";
import compression from "compression";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getAir } from "./aqi.js";
import { makePlan, answer, llmReady, provider } from "./llm.js";
import { buildFallback } from "./fallback.js";
import { normalisePlan } from "./plan.js";
import { readProfile, clean } from "./validate.js";
import { TtlCache } from "./cache.js";
import { DailyBudget } from "./budget.js";
import { limiter, securityMiddleware } from "./security.js";

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");

/**
 * @param {{llmRate?: number, apiRate?: number, dailyCap?: number}} [opts]
 */
export function createApp({
  llmRate = Number(process.env.LLM_RATE) || 10,
  apiRate = 60,
  dailyCap = Number(process.env.LLM_DAILY_CAP) || 500,
} = {}) {
  const app = express();
  const planCache = new TtlCache({ ttlMs: 10 * 60e3, max: 200 });
  const inflight = new Map(); // identical simultaneous requests share one AI call
  const budget = new DailyBudget(dailyCap);
  if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY));

  app.disable("x-powered-by");
  app.use(securityMiddleware());
  app.use(compression());
  app.use(express.json({ limit: "20kb" }));
  app.use("/api", limiter(apiRate));
  app.use(express.static(publicDir, { maxAge: "1h" }));

  const llmLimit = limiter(llmRate);
  const planKey = (profile, air) =>
    crypto
      .createHash("sha256")
      .update(JSON.stringify([provider(), profile, air?.category, Math.round((air?.usAqi ?? -1) / 25), air?.cleanestWindow?.start]))
      .digest("hex");

  app.get("/api/health", (_req, res) => res.json({ ok: true, llm: llmReady() }));

  app.get("/api/aqi", async (req, res) => {
    const city = clean(req.query.city, 80);
    if (!city) return res.status(400).json({ error: "Enter a city or neighbourhood." });
    const air = await getAir(city);
    if (!air)
      return res
        .status(404)
        .json({ error: "Couldn’t find live air data for that place. Check the spelling or pick the AQI band yourself." });
    res.set("Cache-Control", "public, max-age=300").json({ air });
  });

  app.post("/api/plan", llmLimit, async (req, res) => {
    const profile = readProfile(req.body);
    if (!profile.city) return res.status(400).json({ error: "Enter a city or neighbourhood." });
    const air = await getAir(profile.city);
    const key = planKey(profile, air);
    const reply = (plan, source) => res.json({ air, plan, profile, source });

    const cached = planCache.get(key);
    if (cached) return reply(cached, "ai");
    try {
      if (!llmReady()) throw new Error("No LLM key");
      let pending = inflight.get(key);
      if (!pending) {
        if (!budget.take()) throw new Error("Daily AI budget reached");
        pending = makePlan(profile, air || { note: "Live data unavailable", userSelectedBand: profile.aqiBand }).finally(() =>
          inflight.delete(key),
        );
        inflight.set(key, pending);
      }
      reply(planCache.set(key, await pending), "ai");
    } catch (e) {
      console.error("Plan fallback:", e.message);
      reply(buildFallback(profile, air), "fallback");
    }
  });

  app.post("/api/followup", llmLimit, async (req, res) => {
    const question = clean(req.body?.question, 400);
    if (!question) return res.status(400).json({ error: "Type a question first." });
    if (!llmReady()) return res.status(503).json({ error: "The AI service isn’t configured on this server." });
    let plan;
    try {
      plan = normalisePlan(req.body?.plan);
    } catch {
      return res.status(400).json({ error: "Build a plan first, then ask your question." });
    }
    if (!budget.take()) return res.status(503).json({ error: "The AI service has reached its daily limit. Please try again tomorrow." });
    const profile = readProfile(req.body?.profile);
    const air = profile.city ? await getAir(profile.city) : null; // never trust air data sent by the browser
    try {
      res.json({ answer: await answer(question, { plan, profile, air }) });
    } catch (e) {
      console.error("Followup failed:", e.message);
      res.status(502).json({ error: "The AI service didn’t respond. Try again in a moment." });
    }
  });

  app.use("/api", (_req, res) => res.status(404).json({ error: "Not found." }));
  app.use((err, _req, res, _next) => {
    if (err.type === "entity.parse.failed" || err.type === "entity.too.large") return res.status(400).json({ error: "Invalid request." });
    console.error("Unhandled:", err.message);
    res.status(500).json({ error: "Server error." });
  });
  return app;
}
