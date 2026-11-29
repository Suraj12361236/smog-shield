// Every file the page points at must exist, so a moved or renamed asset fails the build instead of the live site.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const PUBLIC = new URL("../public/", import.meta.url).pathname;
const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
const isLocal = (href) => !/^(https?:|data:|#|mailto:)/.test(href);
const exists = (file) => fs.existsSync(file);

test("every local stylesheet and script linked from index.html exists", () => {
  const hrefs = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => m[1]).filter(isLocal);
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]).filter(isLocal);
  assert.ok(hrefs.length >= 10, "expected the split stylesheets");
  for (const file of [...hrefs, ...scripts]) assert.ok(exists(path.join(PUBLIC, file)), `${file} is linked but missing`);
});

test("every url() in the stylesheets resolves from the stylesheet's own folder", () => {
  const dir = path.join(PUBLIC, "styles");
  const sheets = fs.readdirSync(dir).filter((f) => f.endsWith(".css"));
  let checked = 0;
  for (const sheet of sheets) {
    for (const m of fs.readFileSync(path.join(dir, sheet), "utf8").matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      if (!isLocal(m[1])) continue;
      checked++;
      assert.ok(exists(path.resolve(dir, m[1])), `${sheet}: url(${m[1]}) points at a missing file`);
    }
  }
  assert.ok(checked >= 1, "expected at least the wallpaper url()");
});

test("every module imported by the frontend exists", () => {
  const dir = path.join(PUBLIC, "js");
  for (const file of fs.readdirSync(dir, { recursive: true }).filter((f) => String(f).endsWith(".js"))) {
    const source = fs.readFileSync(path.join(dir, String(file)), "utf8");
    for (const m of source.matchAll(/from\s+"(\.[^"]+)"/g)) {
      assert.ok(exists(path.resolve(dir, path.dirname(String(file)), m[1])), `${file} imports ${m[1]}, which is missing`);
    }
  }
});

test("the wallpaper is small enough for a fast first load", () => {
  const kb = fs.statSync(path.join(PUBLIC, "bg.webp")).size / 1024;
  assert.ok(kb < 300, `bg.webp is ${Math.round(kb)} KB`);
});
