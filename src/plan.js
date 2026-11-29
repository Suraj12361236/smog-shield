import crypto from "node:crypto";
import { Router } from "express";
import { getAir } from "../aqi.js";
import { buildFallback } from "../fallback.js";
import { llmReady, makePlan, provider } from "../llm.js";
import { readProfile } from "../validate.js";
import { TtlCache } from "../cache.js";
import { AiUnavailableError } from "../errors.js";
import { log } from "../logger.js";
import { config } from "../config.js";

const AQI_BUCKET = 25; // plans are reused while the AQI stays in the same band of this width

/** Same answer for the same situation: profile, provider, AQI band and cleanest hour. */
function planKey(profile, air) {
  const parts = [provider(), profile, air?.category, Math.round((air?.usAqi ?? -1) / AQI_BUCKET), air?.cleanestWindow?.start];
  return crypto.createHash("sha256").update(JSON.stringify(parts)).digest("hex");
}

/**
 * @param {{ limit: import("express").RequestHandler, budget: import("../budget.js").DailyBudget }} deps
 */
export function planRoutes({ limit, budget }) {
  const router = Router();
  const cache = new TtlCache({ ttlMs: config.planTtlMs, max: config.planCacheMax });
  const inflight = new Map(); // identical simultaneous requests share one AI call

  /** Returns the cached plan, joins an in-flight call, or starts a new one if the daily budget allows. */
  async function aiPlan(key, profile, air) {
    const cached = cache.get(key);
    if (cached) return cached;
    if (!llmReady()) throw new AiUnavailableError("no AI key configured");
    let pending = inflight.get(key);
    if (!pending) {
      if (!budget.take()) throw new AiUnavailableError("daily AI budget reached");
      const context = air || { note: "Live data unavailable", userSelectedBand: profile.aqiBand };
      pending = makePlan(profile, context).finally(() => inflight.delete(key));
      inflight.set(key, pending);
    }
    return cache.set(key, await pending);
  }

  router.post("/plan", limit, async (req, res) => {
    const profile = readProfile(req.body);
    if (!profile.city) return res.status(400).json({ error: "Enter a city or neighbourhood." });
    const air = await getAir(profile.city);
    try {
      res.json({ air, plan: await aiPlan(planKey(profile, air), profile, air), profile, source: "ai" });
    } catch (e) {
      // Expected reasons are routine; anything else (a provider outage, bad output) deserves attention.
      (e instanceof AiUnavailableError ? log.info : log.error)("plan", `serving fallback plan: ${e.message}`);
      res.json({ air, plan: buildFallback(profile, air), profile, source: "fallback" });
    }
  });
  return router;
}
