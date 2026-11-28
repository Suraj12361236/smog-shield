/**
 * Shared shapes, documented once and checked with `npm run typecheck`.
 *
 * @typedef {{ day: string, start: string, end: string, avg: number }} AirWindow  A two-hour window, e.g. start "14:00".
 * @typedef {{ day: string, t: string, pm: number | null }} HourlyReading          One hour of PM2.5 for the chart.
 * @typedef {"pm25" | "pm10" | "no2" | "co"} PollutantId
 * @typedef {object} Air  A live reading for one place, built by src/aqi.js.
 * @property {string} place
 * @property {number | null} usAqi
 * @property {string} category
 * @property {number | null} pm25
 * @property {number | null} pm10
 * @property {number | null} no2
 * @property {number | null} co                      micrograms per cubic metre
 * @property {number | null} pm25xWho
 * @property {AirWindow | null} cleanestWindow
 * @property {AirWindow | null} dirtiestWindow
 * @property {HourlyReading[]} hourly
 * @property {Record<PollutantId, (number | null)[]>} series
 * @property {string | null} asOf
 * @property {string} source
 *
 * @typedef {object} Profile  Cleaned input describing who the plan is for, built by src/validate.js.
 * @property {string} city
 * @property {string} aqiBand
 * @property {string[]} household
 * @property {string} commute
 * @property {string} home
 * @property {string} cooking
 * @property {string} budget
 * @property {string} notes
 * @property {"household" | "community"} mode
 * @property {"en" | "hi"} lang
 *
 * @typedef {"small" | "moderate" | "large"} ImpactLevel
 * @typedef {{ action: string, why: string, impact: string, impactLevel: ImpactLevel }} PlanItem
 * @typedef {{ title: string, icon: string, items: PlanItem[] }} PlanSection
 * @typedef {{ summary: string, level: string, sections: PlanSection[] }} Plan
 */
export {};
