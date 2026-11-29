import { test, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { log } from "../src/logger.js";
import { AiUnavailableError, UpstreamError } from "../src/errors.js";

afterEach(() => {
  mock.restoreAll();
  process.env.LOG_LEVEL = "silent";
});

test("log lines carry a timestamp, level and scope and use the matching console method", () => {
  process.env.LOG_LEVEL = "";
  const out = mock.method(console, "log", () => {});
  const warn = mock.method(console, "warn", () => {});
  const err = mock.method(console, "error", () => {});
  log.info("plan", "hello");
  log.warn("plan", "careful");
  log.error("plan", "broken");
  assert.match(out.mock.calls[0].arguments[0], /^\d{4}-\d\d-\d\dT[\d:.]+Z INFO \[plan\] hello$/);
  assert.match(warn.mock.calls[0].arguments[0], / WARN \[plan\] careful$/);
  assert.match(err.mock.calls[0].arguments[0], / ERROR \[plan\] broken$/);
});

test("errors are logged by message only, never with a stack", () => {
  process.env.LOG_LEVEL = "";
  const err = mock.method(console, "error", () => {});
  log.error("http", new Error("boom"));
  const line = err.mock.calls[0].arguments[0];
  assert.match(line, /\[http\] boom$/);
  assert.doesNotMatch(line, /\n\s+at /);
});

test("LOG_LEVEL=silent suppresses all output", () => {
  process.env.LOG_LEVEL = "silent";
  const out = mock.method(console, "log", () => {});
  log.info("x", "nothing");
  assert.equal(out.mock.callCount(), 0);
});

test("typed errors carry a readable message and their details", () => {
  const upstream = new UpstreamError("Gemini", 429);
  assert.equal(upstream.message, "Gemini 429");
  assert.equal(upstream.status, 429);
  assert.equal(upstream.service, "Gemini");
  assert.ok(upstream instanceof Error);
  const unavailable = new AiUnavailableError("daily AI budget reached");
  assert.equal(unavailable.name, "AiUnavailableError");
  assert.equal(unavailable.message, "daily AI budget reached");
});
