// The page's shared state in one place, changed only through the functions below.

/** @type {import("./types.js").AppContext} */
const state = { plan: null, profile: null, air: null, source: "ai" };

/** The current state. Read it; change it with the setters. */
export const getState = () => state;

/**
 * Records the latest live reading, or null when there is none.
 * @param {import("./types.js").Air | null} air
 */
export function setAir(air) {
  state.air = air;
}

/**
 * Records a freshly built plan together with the reading and profile it was built from.
 * @param {{ plan: import("./types.js").Plan, profile: import("./types.js").Profile, air: import("./types.js").Air | null, source: "ai" | "fallback" }} result
 */
export function setPlanResult({ plan, profile, air, source }) {
  Object.assign(state, { plan, profile, air, source });
}
