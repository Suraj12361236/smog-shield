import { t } from "./i18n.js";

const TIMEOUT_MS = 60_000;

/** Calls the backend and turns network problems into short, translated messages. */
export async function api(path, body) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(path, {
      signal: ctl.signal,
      ...(body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || "Something went wrong. Please try again.");
    return d;
  } catch (e) {
    if (e.name === "AbortError") throw new Error(t("errSlow"));
    if (e instanceof TypeError) throw new Error(t("errOffline"));
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
