import { Router } from "express";
import { llmReady } from "../llm.js";

/** GET /api/health: whether the server is up and an AI key is configured. */
export function healthRoutes() {
  const router = Router();
  router.get("/health", (_req, res) => res.json({ ok: true, llm: llmReady() }));
  return router;
}
