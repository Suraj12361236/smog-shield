import express from "express";
import compression from "compression";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { DailyBudget } from "./budget.js";
import { limiter, securityMiddleware } from "./security.js";
import { notFound, errorHandler } from "./errors.js";
import { healthRoutes } from "./routes/health.js";
import { airRoutes } from "./routes/air.js";
import { planRoutes } from "./routes/plan.js";
import { followupRoutes } from "./routes/followup.js";

const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");

/**
 * Builds the Express app. Options exist so tests can use tiny limits.
 * @param {{ llmRate?: number, apiRate?: number, dailyCap?: number }} [options]
 */
export function createApp({
  llmRate = Number(process.env.LLM_RATE) || config.llmRatePerMinute,
  apiRate = config.apiRatePerMinute,
  dailyCap = Number(process.env.LLM_DAILY_CAP) || config.llmDailyCap,
} = {}) {
  const app = express();
  if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY));

  app.disable("x-powered-by");
  app.use(securityMiddleware());
  app.use(compression());
  app.use(express.json({ limit: config.jsonBodyLimit }));
  app.use("/api", limiter(apiRate));
  app.use(express.static(PUBLIC_DIR, { maxAge: "1h" }));

  const aiDeps = { limit: limiter(llmRate), budget: new DailyBudget(dailyCap) };
  app.use("/api", healthRoutes(), airRoutes(), planRoutes(aiDeps), followupRoutes(aiDeps));
  app.use("/api", notFound);
  app.use(errorHandler);
  return app;
}
