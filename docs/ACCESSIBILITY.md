# Accessibility

## What is built in
- Skip link, one main landmark, a sensible heading order, and labelled form controls with fieldsets and legends.
- Toggle buttons use `aria-pressed` and show a visible tick, so state is not only a colour.
- A screen-reader status message announces "plan ready", errors use an alert, and focus moves to the plan heading when it appears.
- The AQI gauge and the 24-hour chart have text descriptions. The chart's legend uses solid and dashed outlines as well as colour, and its numbers are available in a table.
- Text sizes use `rem`, so browser font settings apply. Touch targets are at least 44px. Focus rings are visible.
- Dark and light themes, reduced-motion and forced-colours support, and print styles.
- Colour pairs meet WCAG AA contrast in both themes.
- Generated text is tagged with the language it was written in, and Hindi uses a Devanagari font stack.

## How it is checked
- Every test run audits the page with axe-core: the empty page, a page with a plan, the Hindi view and the final state.
- Colour contrast was checked with a script while choosing the palette.
- Things automation cannot cover (real screen reader, zoom, forced colours on a real device) are in `QA-CHECKLIST.md`.
