# Manual QA checklist

Automated tests cover logic, the API and the page in jsdom with axe-core. Run these by hand before a release, because jsdom is not a real browser.

## Keyboard and screen reader
- [ ] Tab through the whole page without a mouse. Focus is always visible and the order matches the visual order.
- [ ] The skip link appears on first Tab and jumps to the form.
- [ ] With NVDA, VoiceOver or TalkBack: chips announce "pressed"/"not pressed", the AQI scale reads its text description, "Your plan is ready" is announced, and focus lands on the plan heading.
- [ ] Errors are announced when a city is missing or the server fails.

## Display
- [ ] Zoom to 200% and 400%: no horizontal scrolling and nothing overlaps.
- [ ] Increase the browser's default font size: text scales.
- [ ] Light mode, dark mode and Windows high-contrast (forced colours) are all readable.
- [ ] On a 360px-wide phone, everything is usable and buttons are easy to tap.
- [ ] Print preview shows only the plan.
- [ ] The 24-hour chart is readable at 360px wide, in dark mode and in forced-colours mode, and the solid and dashed outlines are visible.

## Dashboard look
- [ ] Compare with the design mockup: sidebar, greeting, AQI gauge, four pollutant cards with trend lines, health guide, best and worst time, household card and the green banner are all present and aligned.
- [ ] The gauge marker sits at the right place for a low, middle and very high AQI (try Delhi in winter and a clean city).
- [ ] The sidebar becomes a compact top strip below 960px, and cards stack cleanly on a 360px phone.
- [ ] Light theme (set your OS to light mode) is readable and the skyline decoration is subtle.

## Language and content
- [ ] Switch to Hindi: all labels, guidance, the chart text and the generated plan are in Hindi. Remove the API key and confirm the fallback plan is also in Hindi.
- [ ] A fluent Hindi speaker has reviewed `public/js/i18n.js`.

## Live services
- [ ] Run `npm run smoke` with a real API key and confirm every line is PASS.
- [ ] With a real API key: a plan generates in under about 15 seconds and follow-ups answer.
- [ ] Unplugging the network or removing the key still produces a fallback plan.
- [ ] Lighthouse (mobile) scores for Performance, Accessibility and Best Practices are reviewed.
