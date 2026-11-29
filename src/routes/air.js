import { Router } from "express";
import { getAir } from "../aqi.js";
import { clean } from "../validate.js";

const NOT_FOUND = "Couldn’t find live air data for that place. Check the spelling or pick the AQI band yourself.";
const BROWSER_CACHE = "public, max-age=300";

/** GET /api/aqi: live air data for a city. */
export function airRoutes() {
  const router = Router();
  router.get("/aqi", async (req, res) => {
    const city = clean(req.query.city, 80);
    if (!city) return res.status(400).json({ error: "Enter a city or neighbourhood." });
    const air = await getAir(city);
    if (!air) return res.status(404).json({ error: NOT_FOUND });
    res.set("Cache-Control", BROWSER_CACHE).json({ air });
  });
  return router;
}
