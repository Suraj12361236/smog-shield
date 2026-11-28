// Every tunable number in one place, so nothing is hidden in the code that uses it.
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const config = {
  // Network
  upstreamTimeoutMs: 8_000, // Open-Meteo calls
  llmTimeoutMs: 45_000, // AI calls
  jsonBodyLimit: "20kb",

  // Caching
  geocodeTtlMs: 24 * HOUR,
  airTtlMs: 10 * MINUTE,
  planTtlMs: 10 * MINUTE,
  geocodeCacheMax: 1000,
  airCacheMax: 1000,
  planCacheMax: 200,

  // Abuse and cost protection (overridable with LLM_RATE and LLM_DAILY_CAP)
  apiRatePerMinute: 60,
  llmRatePerMinute: 10,
  llmDailyCap: 500,

  // Air data
  hourlyLookahead: 24, // hours shown in the chart and sparklines
  windowFirstHour: 6, // outdoor windows are only suggested between 06:00 and 20:00
  windowLastStartHour: 18,
  windowLengthHours: 2,
  windowCandidates: 26, // look at roughly the next day of windows
  whoPm25Guideline24h: 15, // µg/m³, WHO 2021
};
