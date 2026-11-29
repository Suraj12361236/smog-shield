# Architecture

```mermaid
flowchart LR
  B[Browser: public/js modules] -->|POST /api/plan| A[Express app]
  B -->|GET /api/aqi| A
  A --> V[validate.js: clean input]
  A --> Q[aqi.js: Open-Meteo, cached]
  A --> C{plan cache / in-flight / daily budget}
  C -->|miss| L[llm.js: Gemini or Anthropic]
  C -->|no key, error or cap| F[fallback.js: rule-based plan]
  L --> P[plan.js: validate and limit]
  P --> A
  F --> A
```

## Design decisions

- **Server-side AI calls only.** Keys never reach the browser, and every model output passes through `plan.js` before it is used or cached.
- **Always an answer.** If the key is missing, the model errors, or the daily budget is spent, the person still gets a useful rule-based plan, and the page says so.
- **Honest impact.** Each action is rated small, moderate or large with a plain-language mechanism. The prompt forbids invented numbers. Hard numbers on the page (AQI, PM2.5, WHO multiple, cleanest hours) come from Open-Meteo data, not the model.
- **Instant guidance without the model.** The "What this means today" box is deterministic (standard AQI health bands), so it works even when the AI is slow or unavailable.
- **Dashboard first.** Live readings fill the dashboard cards straight from the server's air data (AQI, PM2.5, PM10, NO₂, CO, 24-hour series), so the page is useful before anyone builds a plan. Pollutants are compared with WHO 24-hour guidelines and labelled in words as well as colour.
- **Small modules with one job.** Routes, prompts, providers, fallback logic and fallback wording are separate files, and the frontend is split the same way (dashboard cards, plan, checklist, follow-up). Lint rules keep functions short.
- **Failures are typed.** Expected situations (no AI key, daily budget spent) are `AiUnavailableError`, provider failures are `UpstreamError`, and the plan route logs them at different levels, so a real outage stands out from routine fallbacks.
- **Text is data.** Everything a person reads lives in locale files, never in logic, so adding a language means adding files, not editing code.
- **No build step.** The frontend is plain ES modules. Pure logic lives in `public/js/logic.js` so it can be tested in Node.
- **Cost and abuse controls.** Per-IP rate limits, a daily AI-call cap, identical-request coalescing and a 10-minute plan cache.
- **Privacy.** No accounts, no database. Plans are not stored on the server. Checked actions and language choice are kept only in the browser's local storage. Logs contain error messages, not profiles.

- **Offline and slow networks.** The frontend gives short, translated messages for offline and timeout cases (60-second limit) instead of hanging.
- **Typed JavaScript.** JSDoc plus `tsc --checkJs` catches type mistakes without a build step.

## Limits

- Caches and the daily budget live in memory, so they reset on restart and are per instance. For several instances, move them to Redis.
- AQI uses the US scale from Open-Meteo, not India's CPCB scale.
