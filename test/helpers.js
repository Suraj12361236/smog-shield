// Test helpers: replace global fetch for outside hosts while letting requests to the local test server through.
export function installFetch(handler) {
  const real = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    const u = String(url);
    if (u.startsWith("http://127.0.0.1")) return real(url, opts);
    calls.push(u);
    const r = await handler(u, opts);
    return new Response(JSON.stringify(r.body ?? {}), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
  };
  return {
    calls,
    restore: () => {
      globalThis.fetch = real;
    },
  };
}

// 48 hourly values: hours 14–15 are cleanest, 08–09 dirtiest, everything else 100.
export function airFixture({ aqi = 320, pm25 = 150 } = {}) {
  const time = [],
    pm = [];
  for (let d = 24; d <= 25; d++)
    for (let h = 0; h < 24; h++) {
      time.push(`2026-11-${d}T${String(h).padStart(2, "0")}:00`);
      pm.push(h === 14 || h === 15 ? 20 : h === 8 || h === 9 ? 300 : 100);
    }
  return {
    current: { time: "2026-11-24T05:15", us_aqi: aqi, pm2_5: pm25, pm10: 210, nitrogen_dioxide: 40, carbon_monoxide: 800 },
    hourly: { time, pm2_5: pm, pm10: pm.map((v) => v * 1.4), nitrogen_dioxide: pm.map(() => 30), carbon_monoxide: pm.map(() => 800) },
  };
}

export const geoFixture = { results: [{ name: "Jaipur", admin1: "Rajasthan", country: "India", latitude: 26.9, longitude: 75.8 }] };

export const planFixture = {
  summary: "Air is hazardous today.",
  level: "Hazardous",
  sections: [
    {
      title: "Today’s routine",
      icon: "🗓️",
      items: [{ action: "Wear an N95 outdoors", why: "It filters fine particles", impact: "Large", impactLevel: "large" }],
    },
  ],
};

// Routes Open-Meteo and LLM URLs to canned bodies.
export function standardRoutes({ llm = planFixture, aqi = true } = {}) {
  return (u) => {
    if (u.includes("geocoding-api")) return aqi ? { body: geoFixture } : { status: 500 };
    if (u.includes("air-quality-api")) return aqi ? { body: airFixture() } : { status: 500 };
    if (u.includes("generativelanguage"))
      return { body: { candidates: [{ content: { parts: [{ text: typeof llm === "string" ? llm : JSON.stringify(llm) }] } }] } };
    if (u.includes("api.anthropic.com")) return { body: { content: [{ type: "text", text: JSON.stringify(llm) }] } };
    return { status: 404 };
  };
}
