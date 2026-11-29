// Frontend tests: the real page and modules run in jsdom, with axe-core auditing accessibility.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { JSDOM } from "jsdom";
import axe from "axe-core";
import { planFixture } from "./helpers.js";

const html = fs.readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const dom = new JSDOM(html, { url: "http://localhost/", runScripts: "outside-only", pretendToBeVisual: true });
const { window } = dom;
const doc = window.document;
const $ = (id) => doc.getElementById(id);

Object.assign(globalThis, { window, document: doc, localStorage: window.localStorage });
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
window.eval(axe.source);

const air = {
  place: "Jaipur, Rajasthan, India",
  usAqi: 320,
  category: "Hazardous",
  pm25: 150,
  cleanestWindow: { day: "2026-11-24", start: "14:00", end: "16:00" },
  dirtiestWindow: { day: "2026-11-24", start: "08:00", end: "10:00" },
  hourly: Array.from({ length: 24 }, (_, i) => ({
    day: "2026-11-24",
    t: `${String(i).padStart(2, "0")}:00`,
    pm: i === 14 || i === 15 ? 20 : i === 8 || i === 9 ? 300 : 100,
  })),
  pm10: 210,
  no2: 30,
  co: 800,
  series: {
    pm25: Array.from({ length: 24 }, (_, i) => 100 + i),
    pm10: Array.from({ length: 24 }, (_, i) => 150 + i),
    no2: Array.from({ length: 24 }, () => 30),
    co: Array.from({ length: 24 }, () => 800),
  },
  asOf: "2026-11-24T05:15",
  source: "Open-Meteo air quality (US AQI scale)",
};
const plan = {
  ...planFixture,
  sections: [
    {
      title: "Today’s routine",
      icon: "🗓️",
      items: [
        ...planFixture.sections[0].items,
        { action: "Wet-mop instead of sweeping", why: "Sweeping lifts dust", impact: "Small", impactLevel: "small" },
      ],
    },
    {
      title: "Watch for",
      icon: "⚠️",
      items: [{ action: "Breathlessness or chest tightness", why: "Smog can affect lungs", impact: "See a doctor", impactLevel: "large" }],
    },
  ],
};

const routes = {};
globalThis.fetch = async (url) => {
  const r = routes[new URL(url, "http://localhost").pathname];
  if (!r) return new Response("{}", { status: 404 });
  return new Response(JSON.stringify(r.body), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
};

const wait = async (cond, ms = 1500) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (cond()) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error("Timed out waiting for the page to update");
};
const submit = () => $("form").dispatchEvent(new window.Event("submit", { cancelable: true, bubbles: true }));
const byText = (sel, text) => [...doc.querySelectorAll(sel)].find((n) => n.textContent.trim() === text);
const audit = async () => (await window.axe.run(doc, { rules: { "color-contrast": { enabled: false } } })).violations;
const describe = (v) => v.map((x) => `${x.id}: ${x.nodes.map((n) => n.target).join(", ")}`).join("\n");

before(async () => {
  await import("../public/js/main.js");
});

test("the page starts in English with a skip link, a main landmark and an h1", async () => {
  assert.equal(doc.documentElement.lang, "en");
  assert.equal(doc.querySelector(".skip").getAttribute("href"), "#main");
  assert.ok(doc.querySelector("main#main"));
  assert.equal(doc.querySelectorAll("h1").length, 1);
});

test("before any search the dashboard shows an empty state and a greeting", () => {
  assert.equal($("air-empty").hidden, false);
  assert.equal($("air").hidden, true);
  assert.equal($("live").hidden, true);
  assert.match($("greet").textContent, /^Good (morning|afternoon|evening)!$/);
  assert.match($("greet-sub").textContent, /Enter your city/);
});

test("the initial page has no axe accessibility violations", async () => {
  const v = await audit();
  assert.equal(v.length, 0, describe(v));
});

test("checking air without a city shows an alert and returns focus to the field", () => {
  $("check").click();
  assert.equal($("error").hidden, false);
  assert.match($("error").textContent, /Enter a city/);
  assert.equal($("error").getAttribute("role"), "alert");
  assert.equal(doc.activeElement.id, "city");
});

test("checking air shows the reading, a text alternative for the scale, and activity guidance", async () => {
  routes["/api/aqi"] = { body: { air } };
  $("city").value = "Jaipur";
  $("check").click();
  await wait(() => !$("air").hidden);
  assert.match($("air").querySelector(".big").textContent, /^320/);
  assert.match($("air").querySelector(".scale").getAttribute("aria-label"), /AQI 320.*Hazardous/);
  assert.match($("air").querySelector(".guide").textContent, /Stay indoors with windows closed/);
  assert.match($("air").textContent, /14:00–16:00/);
  const chart = $("air").querySelector(".chart svg");
  assert.equal(chart.getAttribute("role"), "img");
  assert.match(chart.getAttribute("aria-label"), /Cleanest window 14:00–16:00, worst window 08:00–10:00/);
  assert.equal(chart.querySelectorAll("rect").length, 24);
  assert.equal(chart.querySelectorAll("rect.best").length, 2);
  assert.equal(chart.querySelectorAll("rect.worst").length, 2);
  assert.equal($("air").querySelectorAll(".table-alt tbody tr").length, 24);
  assert.equal($("error").hidden, true);
});

test("the dashboard fills the pollutant, time, health and household cards", () => {
  const cards = [...doc.querySelectorAll(".pollutant")];
  assert.deepEqual(
    cards.map((c) => c.querySelector(".poll-name").textContent),
    ["PM2.5", "PM10", "NO₂", "CO"],
  );
  assert.deepEqual(
    cards.map((c) => c.dataset.s),
    ["bad", "bad", "warn", "ok"],
  );
  assert.match(cards[0].textContent, /150µg\/m³/);
  assert.match(cards[0].textContent, /10× WHO guideline/);
  assert.match(cards[3].textContent, /0\.8mg\/m³/);
  assert.match(cards[3].textContent, /Within WHO guideline/);
  cards.forEach((c) => assert.equal(c.querySelectorAll(".spark polyline").length, 1));
  assert.equal(doc.querySelector(".badge").dataset.g, "g5");
  assert.match($("aqi-body").textContent, /Updated: 5:15 AM/);
  assert.match($("time-body").textContent, /2 PM – 4 PM/);
  assert.match($("time-body").textContent, /8 AM – 10 AM/);
  assert.equal(doc.querySelectorAll("#health-body .tips li").length, 3);
  assert.match($("health-body").textContent, /Stay indoors with windows closed/);
  assert.match($("house-body").textContent, /Choose who’s at home/);
  assert.equal($("live").hidden, false);
  assert.match($("greet-sub").textContent, /Jaipur/);
  assert.equal($("side-city").textContent, air.place);
  assert.equal(window.localStorage.getItem("ss_city"), "Jaipur");
});

test("household chips toggle and expose their state", () => {
  const chip = byText(".chip", "Young children");
  assert.equal(chip.getAttribute("aria-pressed"), "false");
  chip.click();
  assert.equal(chip.getAttribute("aria-pressed"), "true");
  assert.match($("house-body").textContent, /Young children/);
});

test("building a plan renders it, moves focus to its heading and announces it", async () => {
  routes["/api/plan"] = { body: { air, plan, profile: { city: "Jaipur", household: ["Young children"], lang: "en" }, source: "ai" } };
  submit();
  await wait(() => doc.querySelector("#plan .sec"));
  assert.equal(doc.activeElement.id, "plan-h");
  assert.equal($("status").textContent, "Your plan is ready.");
  assert.equal(doc.querySelectorAll("#plan .item").length, 3);
  assert.match($("air").querySelector(".guide").textContent, /more sensitive to smog/);
  assert.equal($("go").disabled, false);
});

test("the page with a plan has no axe accessibility violations", async () => {
  const v = await audit();
  assert.equal(v.length, 0, describe(v));
});

test("ticking an action updates the tally and is remembered", () => {
  assert.match(doc.querySelector(".tally").textContent, /Tick the actions/);
  const box = doc.querySelector("#plan .item input");
  box.checked = true;
  box.dispatchEvent(new window.Event("change", { bubbles: true }));
  assert.equal(doc.querySelector(".tally").textContent, "You’ve committed to 1 action, 1 of them with a large impact.");
  assert.ok(box.closest(".item").classList.contains("done"));
  assert.ok(Object.keys(JSON.parse(window.localStorage.getItem("ss_done"))).length === 1);
});

test("copying the plan announces success", async () => {
  let copied = "";
  Object.defineProperty(window.navigator, "clipboard", {
    value: {
      writeText: async (t) => {
        copied = t;
      },
    },
    configurable: true,
  });
  byText("#plan button", "Copy the plan").click();
  await wait(() => $("status").textContent === "Copied to clipboard");
  assert.match(copied, /Wear an N95 outdoors/);
});

test("sharing uses the share sheet when the browser has one", async () => {
  let shared = null;
  Object.defineProperty(window.navigator, "share", {
    value: async (data) => {
      shared = data;
    },
    configurable: true,
  });
  byText("#plan button", "Share").click();
  await wait(() => $("status").textContent === "Shared");
  assert.match(shared.text, /Smog Shield, Jaipur, Rajasthan, India: US AQI 320 \(Hazardous\)/);
  assert.match(shared.text, /1\. Wear an N95 outdoors/);
  assert.doesNotMatch(shared.text, /https?:/);
});

test("sharing a cancelled share sheet says nothing, and without a share sheet it opens WhatsApp", async () => {
  $("status").textContent = "";
  Object.defineProperty(window.navigator, "share", {
    value: async () => {
      throw Object.assign(new Error("closed"), { name: "AbortError" });
    },
    configurable: true,
  });
  byText("#plan button", "Share").click();
  await new Promise((r) => setTimeout(r, 50));
  assert.equal($("status").textContent, "");

  Object.defineProperty(window.navigator, "share", { value: undefined, configurable: true });
  let opened = null;
  window.open = (url, target, features) => {
    opened = { url, target, features };
  };
  byText("#plan button", "Share").click();
  await wait(() => $("status").textContent === "Opening WhatsApp");
  assert.match(opened.url, /^https:\/\/wa\.me\/\?text=Smog%20Shield%2C%20Jaipur/);
  assert.equal(opened.features, "noopener");
});

test("follow-up answers appear in a live region, and failures are shown as errors", async () => {
  routes["/api/followup"] = { body: { answer: "Use a HEPA purifier." } };
  doc.getElementById("fu-q").value = "Which purifier?";
  byText("#plan button", "Ask").click();
  await wait(() => doc.querySelector(".ans").textContent === "Use a HEPA purifier.");
  assert.equal(doc.querySelector(".ans").getAttribute("aria-live"), "polite");

  routes["/api/followup"] = { status: 503, body: { error: "The AI service isn’t configured on this server." } };
  byText("#plan button", "Ask").click();
  await wait(() => doc.querySelector(".ans").classList.contains("err"));
  assert.match(doc.querySelector(".ans").textContent, /isn’t configured/);
});

test("the language toggle switches the interface, guidance and document language to Hindi and back", async () => {
  $("lang").click();
  assert.equal(doc.documentElement.lang, "hi");
  assert.equal(doc.querySelector('label[for="city"]').textContent, "शहर या मोहल्ला");
  assert.match($("air").querySelector(".guide").textContent, /खतरनाक/);
  assert.equal($("lang").textContent, "English");
  const v = await audit();
  assert.equal(v.length, 0, describe(v));
  $("lang").click();
  assert.equal(doc.documentElement.lang, "en");
  assert.equal(doc.querySelector('label[for="city"]').textContent, "City or neighbourhood");
});

test("server errors are shown to the person as an alert", async () => {
  routes["/api/plan"] = { status: 400, body: { error: "Enter a city or neighbourhood." } };
  submit();
  await wait(() => !$("error").hidden);
  assert.match($("error").textContent, /Enter a city/);
  assert.equal($("go").textContent, "Build my plan");
});

test("a plan generated in English stays tagged English when the interface is switched to Hindi", async () => {
  routes["/api/plan"] = { body: { air, plan, profile: { city: "Jaipur", household: [], lang: "en" }, source: "fallback" } };
  submit();
  await wait(() => doc.querySelector("#plan .note")?.textContent.includes("built-in rules"));
  $("lang").click();
  assert.equal(doc.querySelector("#plan .generated").lang, "en");
  assert.match(doc.querySelector("#plan .note").textContent, /अंतर्निहित नियमों/);
  $("lang").click();
});

test("network failures are explained in plain language", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError("fetch failed");
  };
  submit();
  await wait(() => !$("error").hidden && /offline/.test($("error").textContent));
  assert.equal($("go").disabled, false);
  globalThis.fetch = real;
});

test("the final page state, chart and table included, has no axe violations", async () => {
  routes["/api/plan"] = { body: { air, plan, profile: { city: "Jaipur", household: [], lang: "en" }, source: "ai" } };
  submit();
  await wait(() => doc.querySelector("#plan .tally") && $("error").hidden);
  const v = await audit();
  assert.equal(v.length, 0, describe(v));
});

test("the community banner button preselects the community option", () => {
  $("cta-community").click();
  assert.equal(doc.querySelector('input[value="community"]').checked, true);
  doc.querySelector('input[value="household"]').checked = true;
});

test("the health guide link opens the explainer", async () => {
  await new Promise((r) => setTimeout(r, 50)); // let the previous test's anchor navigation settle
  assert.equal($("learn").open, false);
  window.location.hash = "#learn";
  await wait(() => $("learn").open);
});
