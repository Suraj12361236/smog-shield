# Decisions and trade-offs

Each entry says what was chosen, why, and what it costs.

## One Node app serves the API and the page
**Why:** one thing to deploy and nothing to keep in sync between two hosts.
**Cost:** the frontend and backend scale together, which is fine at this size.

## Plain JavaScript modules, no frontend framework or build step
**Why:** the page is small, loads fast and anyone can read it without learning a toolchain.
**Cost:** DOM building is written by hand, so the code is longer than it would be in a framework. It is split into small modules to keep that manageable.

## JSDoc and `tsc` instead of TypeScript
**Why:** real type checking (`npm run typecheck`) without a compile step.
**Cost:** types live in comments, which is less pleasant than `.ts` files.

## The AI writes the advice; data supplies the numbers
**Why:** a language model can invent figures. Every number on the page (AQI, pollutants, cleanest hours) comes from Open-Meteo, and the AI is told to quote it, never create it.
**Cost:** the AI cannot add information that the data doesn't contain.

## A rule-based plan is always available
**Why:** a health tool should not show an error because an API key ran out. If the AI is unavailable, fails or the daily limit is reached, the server answers with a plan built from rules, and the page says so.
**Cost:** two code paths to maintain. A test builds the fallback for every combination of profile choices in both languages so neither path rots.

## Caches and the daily AI limit are in memory
**Why:** simple, no extra service to run, and enough for a single small server.
**Cost:** they reset on restart and aren't shared between servers. A shared store such as Redis would be the next step when scaling.

## Free air data and the US AQI scale
**Why:** Open-Meteo needs no key and gives hourly pollutant data for any city.
**Cost:** the scale differs from India's CPCB AQI. The page says so.

## Text lives in locale files, not in code
**Why:** adding a language means adding files, not editing logic. A test fails if English and Hindi get out of step.
**Cost:** a little indirection when reading the code.

## Cost protection for a free API key
**Why:** per-IP rate limits, a daily cap on AI calls, and sharing one AI call between identical requests keep a public demo from using up a free quota.
**Cost:** under heavy use some people get the rule-based plan instead of an AI one.

## Sharing sends text only, never a link
**Why:** the point of sharing is to get the advice to family and neighbours. A link would also send strangers to a service that runs on a free AI quota, so the shared text is a short summary with the day's reading and the top three actions.
**Cost:** people who want the full plan have to copy it or ask for the app separately.
