// One place for log output, so every line has the same shape and tests can silence it with LOG_LEVEL=silent.
const CONSOLE_METHOD = { info: "log", warn: "warn", error: "error" };

/**
 * Writes "2026-11-29T10:00:00.000Z ERROR [scope] message". Errors are logged by message only,
 * and callers never pass request data, so nothing personal ends up in the logs.
 * @param {"info" | "warn" | "error"} level
 * @param {string} scope  which part of the app is speaking
 * @param {unknown} detail  a message, or an Error whose message is used
 */
function write(level, scope, detail) {
  if (process.env.LOG_LEVEL === "silent") return;
  const message = detail instanceof Error ? detail.message : String(detail);
  console[CONSOLE_METHOD[level]](`${new Date().toISOString()} ${level.toUpperCase()} [${scope}] ${message}`);
}

/** Logging functions, one per level. Each takes a scope and a message or Error. */
export const log = {
  /** Routine events. */
  info: (scope, detail) => write("info", scope, detail),
  /** Something unusual that did not stop the request. */
  warn: (scope, detail) => write("warn", scope, detail),
  /** Something failed and needs attention. */
  error: (scope, detail) => write("error", scope, detail),
};
