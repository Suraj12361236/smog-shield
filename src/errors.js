// Error types and the last-resort Express handlers: clean JSON errors, never a stack trace.
import { log } from "./logger.js";

/** The AI service can't be used right now for an expected reason: no key is set, or the daily budget is spent. */
export class AiUnavailableError extends Error {
  /** @param {string} reason */
  constructor(reason) {
    super(reason);
    this.name = "AiUnavailableError";
  }
}

/** An outside service answered with an error status. */
export class UpstreamError extends Error {
  /**
   * @param {string} service  e.g. "Gemini"
   * @param {number} status  HTTP status it returned
   */
  constructor(service, status) {
    super(`${service} ${status}`);
    this.name = "UpstreamError";
    this.service = service;
    this.status = status;
  }
}

/** Unknown /api routes. */
export const notFound = (_req, res) => res.status(404).json({ error: "Not found." });

/** Bad JSON and oversized bodies are the caller's fault (400); anything else is ours (500). */
export function errorHandler(err, _req, res, _next) {
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") return res.status(400).json({ error: "Invalid request." });
  log.error("http", err);
  res.status(500).json({ error: "Server error." });
}
