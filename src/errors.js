// Last-resort handlers: clean JSON errors, never a stack trace.

/** Unknown /api routes. */
export const notFound = (_req, res) => res.status(404).json({ error: "Not found." });

/** Bad JSON and oversized bodies are the caller's fault (400); anything else is ours (500). */
export function errorHandler(err, _req, res, _next) {
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") return res.status(400).json({ error: "Invalid request." });
  console.error("Unhandled:", err.message);
  res.status(500).json({ error: "Server error." });
}
