// The page and the server must agree on the values they exchange.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { WHO, readProfile } from "../src/validate.js";

const html = fs.readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const optionValues = (id) => {
  const select = html.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`));
  assert.ok(select, `no <select id="${id}">`);
  return [...select[1].matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
};

test("household chips in the page are exactly the values the server accepts", () => {
  const chips = [...html.matchAll(/class="chip"[^>]*data-v="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual([...chips].sort(), [...WHO].sort());
});

test("every select option survives server-side cleaning unchanged", () => {
  for (const id of ["aqiBand", "commute", "home", "cooking", "budget"]) {
    const values = optionValues(id);
    assert.ok(values.length >= 3, `${id} has too few options`);
    for (const value of values) {
      const profile = readProfile({ [id === "aqiBand" ? "aqiBand" : id]: value });
      assert.equal(profile[id], value, `${id} value "${value}" would be altered or cut`);
    }
  }
});

test("the plan-for options match the modes the server knows", () => {
  const modes = [...html.matchAll(/name="mode" value="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(modes.sort(), ["community", "household"]);
  for (const mode of modes) assert.equal(readProfile({ mode }).mode, mode);
});
