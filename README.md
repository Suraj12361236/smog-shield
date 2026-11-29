# Smog Shield

![CI](https://github.com/Suraj12361236/smog-shield/actions/workflows/ci.yml/badge.svg)

An AQI number tells you the air is bad. It doesn't tell a parent whether the kids should go to school today. Smog Shield turns live air data into decisions: what to do today, what to change at home, and what a school or housing society can do together.

## What it does

- Shows the live AQI for a city with PM2.5, PM10, NO₂ and CO, 24-hour trends, and the cleanest and worst hours to be outside.
- Builds a personal plan from who is at home (children, elders, asthma), how they commute and how they cook. Every action says why it works and how much it matters.
- Has a mode for schools, housing societies and workplaces.
- Lets you share a short version of the plan (today's reading and the top three actions) through the phone's share sheet or WhatsApp.
- Works in English and Hindi, in dark and light themes.
- Still gives a useful plan when the AI is unavailable (a rule-based plan, clearly labelled).

## Quick start

You need Node.js 20 or newer.

```bash
npm install
cp .env.example .env     # put your GEMINI_API_KEY in .env (Windows: copy .env.example .env)
npm start                # http://localhost:3000
```

Without a key the app still runs and serves the rule-based plan.

| Command | What it does |
| --- | --- |
| `npm run check` | Lint, format check, type check and all tests in one go |
| `npm test` | The test suite (no network or API key needed) |
| `npm run coverage` | Tests with a coverage report |
| `npm run smoke` | Tries the real Open-Meteo API and your AI key and prints PASS, WARN or FAIL |

## How it works

1. The browser sends a city and a household profile.
2. The server looks up live air data from Open-Meteo (no key needed) and cleans the profile.
3. The AI (Gemini, or Claude if configured) writes the plan from that data. It never supplies the air numbers.
4. The server checks the AI's answer. If the AI is unavailable, fails or the daily limit is reached, a rule-based plan is used instead.
5. The page shows the dashboard and the plan. Ticked actions are remembered in the browser only.

## Project layout

| Path | What is in it |
| --- | --- |
| `src/` | The Express server: `routes/` (one file per endpoint), `aqi.js` (air data), `llm.js` and `prompts.js` (AI), `fallback.js` and `locales/` (rule-based plan and its English and Hindi text), `validate.js` and `plan.js` (input checks) |
| `public/` | The page: `index.html`, `styles/` (small CSS files), `js/` (small modules) and `js/locales/` (English and Hindi UI text) |
| `test/` | Unit, API and page tests |
| `docs/` | `ARCHITECTURE.md`, `DECISIONS.md`, `ACCESSIBILITY.md` and a manual QA checklist |

API: `GET /api/health`, `GET /api/aqi?city=`, `POST /api/plan`, `POST /api/followup`.

## Quality

- 105 automated tests (about 98% line coverage) cover the air logic, input checks, the API with mocked outside services, and the real page running in a simulated browser, including accessibility audits.
- Lint rules limit function length and complexity, require a doc comment on every exported function and ban stray `console` calls. Types are checked with `tsc` over JSDoc comments.
- CI runs all of this plus `npm audit` on every push.
- Security measures are listed in `SECURITY.md`, accessibility work in `docs/ACCESSIBILITY.md`, and the reasoning behind the main choices in `docs/DECISIONS.md`.

## Limitations

- The AQI uses the US scale from Open-Meteo, which differs from India's CPCB scale. Comparisons with WHO guidelines are only an indication.
- Caches and the daily AI limit live in memory, so they reset when the server restarts and are not shared between servers.
- Not yet checked: a real screen reader, and a real-browser pass of the layout (see `docs/QA-CHECKLIST.md`).
- This is general guidance, not medical advice.

## Built with AI assistance

I built this with an AI coding assistant (Claude) and used the tests, linting and type checks to verify the result. The app itself calls the Gemini API to write plans and answer follow-up questions.

## Deploy

Create a web service on Render (or any Node host) with build command `npm install` and start command `npm start`. Add the variables from `.env.example`, including `TRUST_PROXY=1`. One service serves both the API and the page.

## License

MIT
