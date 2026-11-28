# Contributing

## Setup
```
npm install
cp .env.example .env
npm start
```

## Before you push
```
npm run lint && npm run format:check && npm run typecheck && npm test
```
CI runs the same checks plus `npm audit` and coverage.

## Conventions
- **Keep functions small.** Lint fails above 60 lines, complexity 12 or nesting depth 4. If you hit a limit, split the function.
- **No magic numbers.** Put tunable values in `src/config.js` and name them.
- **Text is data.** Never put user-visible wording in logic. UI text goes in `public/js/locales/`, fallback-plan text in `src/locales/`. Add every key to both languages; `test/locales.test.js` checks this.
- **Document shapes once.** Add or change shared shapes in `src/types.js` and use `@param {import("./types.js").Plan}` style annotations.
- **Treat input as untrusted.** Anything from the browser goes through `src/validate.js` or `src/plan.js` before use.
- **Test behaviour, not wiring.** Mock `fetch` for outside services (see `test/helpers.js`). Page tests run in jsdom and include an axe accessibility audit.
- **Keep the app useful without the AI.** Any new feature that depends on the model needs a rule-based fallback.
