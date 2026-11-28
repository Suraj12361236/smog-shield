import { Router } from "express";
import { llmReady } from "../llm.js";

export function healthRoutes() {
  const router = Router();
  router.get("/health", (_req, res) => res.json({ ok: true, llm: llmReady() }));
  return router;
}
