import { Router } from "express";
import { getAir } from "../aqi.js";
import { answer, llmReady } from "../llm.js";
import { normalisePlan } from "../plan.js";
import { clean, readProfile } from "../validate.js";
import { log } from "../logger.js";

/**
 * @param {{ limit: import("express").RequestHandler, budget: import("../budget.js").DailyBudget }} deps
 */
export function followupRoutes({ limit, budget }) {
  const router = Router();
  router.post("/followup", limit, async (req, res) => {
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
      log.error("followup", e);
      res.status(502).json({ error: "The AI service didn’t respond. Try again in a moment." });
    }
  });
  return router;
}
