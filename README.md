# Smog Shield

A GenAI assistant that helps families, schools and communities cope with severe winter smog. It reads live air quality for your city and shows it on a dark, glass-style dashboard: an AQI gauge, PM2.5, PM10, NO₂ and CO cards with 24-hour trends, the best and worst times to go out, a health guide and household advice. Below that, it builds a personal plan (routine, indoor air hacks, greener swaps) for your household or your school, society or workplace, and explains the impact of every choice. Available in English and Hindi, in dark and light themes.

## Run it

```bash
npm install
cp .env.example .env      # add GEMINI_API_KEY (or LLM_PROVIDER=anthropic and ANTHROPIC_API_KEY)
npm start                 # http://localhost:3000
npm test                  # 83 tests, no network or API key needed
npm run coverage          # same tests with a coverage report
npm run lint && npm run format:check && npm run typecheck
npm run smoke             # live check against real Open-Meteo and your AI key
```

Without an API key the app still works: it serves a rule-based plan, in English or Hindi, and says so.

## Structure

| Path | Role |
| --- | --- |
| `server.js` | Starts the app and handles shutdown |
| `src/app.js` | Builds the Express app from small parts (security, parsing, routes, errors) |
| `src/routes/` | One file per endpoint group: `health`, `air`, `plan`, `followup` |
| `src/aqi.js` | Open-Meteo geocoding and air quality (no key), cleanest and worst hours, caching |
| `src/llm.js`, `src/prompts.js` | Gemini or Anthropic calls, and the prompt wording kept separate from networking |
| `src/fallback.js`, `src/locales/` | Rule-based plan: the logic picks the advice, the locale files hold the English and Hindi text |
| `src/plan.js`, `src/validate.js` | Validate and size-limit plans and all user input |
| `src/security.js`, `src/errors.js` | Security headers, rate limiters, clean JSON errors |
| `src/cache.js`, `src/budget.js`, `src/config.js` | TTL cache, daily AI-call cap, and every tunable number in one place |
| `src/types.js` | Shared shapes (Air, Profile, Plan) documented once with JSDoc |
| `public/js/` | Frontend ES modules: `main.js` wires events; `air.js`, `gauge.js`, `chart.js` draw the dashboard; `plan.js`, `checklist.js`, `followup.js` draw the plan; `logic.js` holds the testable maths |
| `public/js/locales/` | English and Hindi UI strings, kept in sync by a test |
| `test/` | `node:test` suites with mocked network calls, jsdom page tests and axe audits |
| `scripts/smoke.js` | Live smoke test against the real services |
| `docs/` | Architecture notes and a manual QA checklist |
| `Dockerfile`, `.github/workflows/ci.yml` | Non-root container; CI runs lint, format, types, audit and coverage on Node 20 and 22 |

## API

- `GET /api/health`: status and whether an LLM key is set
- `GET /api/aqi?city=Delhi`: live air reading
- `POST /api/plan`: profile in, `{ air, plan, profile, source }` out
- `POST /api/followup`: `{ question, plan, profile }` in, `{ answer }` out (air data is re-fetched server-side)

## Design

The interface follows a dark glass-card dashboard: sidebar navigation, a greeting that changes with the time of day, a city search with a Live badge, and cards for the AQI gauge, pollutants, health guide, best and worst times, household recommendations and a 24-hour chart. Illustrations are inline SVG and emoji, so there are no image files to host. Replace the skyline in `style.css` (`--skyline`) or add your own artwork if you want something closer to a hand-drawn look. Colours are WCAG AA checked in both themes.

## Background art

`public/bg.webp` is the dark-theme wallpaper (1920×1080), rendered procedurally rather than photographed or AI-generated. To remove it, delete the `--wallpaper` line in `style.css`. To use a different image, replace `public/bg.webp`.

## Security

- API keys live only on the server and are read from the environment.
- `helmet` sets a strict Content-Security-Policy (scripts from self only, Google Fonts for styles and fonts), plus `nosniff` and frame blocking.
- All input is cleaned and length-capped. Household values are checked against an allow-list.
- Plans sent back by the browser are re-validated and size-limited. Air data is never trusted from the client.
- Prompts treat user data as data, and follow-up questions are JSON-quoted.
- Rate limits: 60 API requests and `LLM_RATE` (default 10) AI requests per IP per minute. Set `TRUST_PROXY=1` behind Render, Railway or Heroku.
- The page tells users what is sent to the AI service. No names or contact details are stored or logged.

## Efficiency

Geocoding is cached for 24 hours, air readings for 10 minutes, and identical plan requests for 10 minutes. Identical simultaneous requests share one AI call, and a daily cap (`LLM_DAILY_CAP`) bounds cost, after which people still get rule-based plans. Responses are gzip-compressed, static files are cached, and every upstream call has a timeout.

## Accessibility

Checked automatically with axe-core on every test run (initial, with a plan, and in Hindi). Skip link, labelled controls, fieldsets and legends, `aria-pressed` toggles with a visible tick, a screen-reader status region, an error `alert`, focus moved to the plan heading when it is ready, a text alternative for the AQI scale, 44px touch targets, visible focus rings, reduced-motion support, dark mode, print styles, and WCAG AA colour contrast in both themes (checked by script). Text sizes use rem so browser font settings apply, forced-colours mode is handled, generated content is language-tagged, and Hindi uses a Devanagari font stack. See `docs/QA-CHECKLIST.md` for the manual checks that automation can't cover.

## Deploy

Push to GitHub, create a Render (or Railway) web service with build `npm install` and start `npm start`, and add the env vars from `.env.example`. The frontend is served by the same app.

## Code quality

The lint rules cap function length (60 lines), complexity (12), nesting depth and parameter count, so the structure above stays enforced. Types are documented once in `src/types.js` and checked with `tsc`. Every tunable number lives in `src/config.js`. A locale test fails the build if English and Hindi strings drift apart or if code uses a text key that isn't defined. See `CONTRIBUTING.md` for conventions.

## Testing

83 tests with about 98% line coverage: unit tests for air logic, validation, caching and budgets; API tests with mocked Open-Meteo and AI responses; and page tests that run the real frontend in jsdom (user flows, Hindi toggle, errors) with axe-core audits. Types are checked with `tsc` over the JSDoc-annotated JavaScript. `npm run smoke` runs the app against the real Open-Meteo API and your AI key, and reports PASS, WARN or FAIL. Real-browser and screen-reader checks are listed in `docs/QA-CHECKLIST.md`.

## Notes

- The "Next 24 hours" chart shows forecast PM2.5 with a text description, a legend that doesn't rely on colour alone (solid and dashed outlines), and a data table.
- AQI values use the US AQI scale from Open-Meteo, which differs from India's CPCB AQI.
- The WHO 24-hour PM2.5 guideline used for comparison is 15 µg/m³.
- Guidance is general and not medical advice.
