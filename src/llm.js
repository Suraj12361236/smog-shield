// Provider-agnostic LLM calls: Gemini (default) or Anthropic, chosen with LLM_PROVIDER.
import { config } from "./config.js";
import { UpstreamError } from "./errors.js";
import { normalisePlan } from "./plan.js";
import { planPrompt, followupPrompt } from "./prompts.js";

export { planPrompt };

/** The configured AI provider: "gemini" (default) or "anthropic". */
export const provider = () => (process.env.LLM_PROVIDER || "gemini").toLowerCase();
/** True when the configured provider has an API key. */
export const llmReady = () => (provider() === "anthropic" ? !!process.env.ANTHROPIC_API_KEY : !!process.env.GEMINI_API_KEY);

const post = (url, headers, body) =>
  fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(config.llmTimeoutMs),
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

async function callAnthropic(prompt) {
  const r = await post(
    "https://api.anthropic.com/v1/messages",
    { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    { model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: 2500, messages: [{ role: "user", content: prompt }] },
  );
  if (!r.ok) throw new UpstreamError("Anthropic", r.status);
  return (await r.json()).content.map((block) => block.text || "").join("");
}

async function callGemini(prompt, json) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const r = await post(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    { "x-goog-api-key": process.env.GEMINI_API_KEY },
    { contents: [{ parts: [{ text: prompt }] }], generationConfig: json ? { responseMimeType: "application/json" } : {} },
  );
  if (!r.ok) throw new UpstreamError("Gemini", r.status);
  const data = await r.json();
  return data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("") || "";
}

const callLLM = (prompt, { json = false } = {}) => (provider() === "anthropic" ? callAnthropic(prompt) : callGemini(prompt, json));

/**
 * Parses JSON that a model may have wrapped in a markdown code fence.
 * @param {string} text
 */
export const parseJson = (text) => JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim());

/**
 * Asks the model for a plan and validates what comes back.
 * @param {import("./types.js").Profile} profile
 * @param {import("./types.js").Air | object | null} air
 * @returns {Promise<import("./types.js").Plan>}
 */
export async function makePlan(profile, air) {
  return normalisePlan(parseJson(await callLLM(planPrompt(profile, air), { json: true })));
}

/** Answers a follow-up question in under 150 words. */
export async function answer(question, context) {
  return (await callLLM(followupPrompt(question, context))).trim();
}
