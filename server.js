import "dotenv/config";
import { createApp } from "./src/app.js";
import { llmReady } from "./src/llm.js";

const port = process.env.PORT || 3000;
const server = createApp().listen(port, () =>
  console.log(`Smog Shield on http://localhost:${port} (LLM ${llmReady() ? "ready" : "not configured, using fallback plans"})`),
);

// Finish in-flight requests before exiting when the host stops the container.
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => server.close(() => process.exit(0)));
process.on("unhandledRejection", (/** @type {any} */ e) => console.error("Unhandled rejection:", e?.message || e));
