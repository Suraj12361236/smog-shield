import helmet from "helmet";
import rateLimit from "express-rate-limit";

/**
 * Per-IP rate limiter allowing `limit` requests a minute.
 * @param {number} limit
 */
export const limiter = (limit) =>
  rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests. Please wait a minute and try again." },
  });

const csp = {
  useDefaults: false,
  directives: {
    "default-src": ["'self'"],
    "script-src": ["'self'"],
    "style-src": ["'self'", "https://fonts.googleapis.com"],
    "font-src": ["https://fonts.gstatic.com"],
    "img-src": ["'self'", "data:"],
    "connect-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  },
};

/** Security headers for every response, plus cache rules that keep personal plans out of shared caches. */
export function securityMiddleware() {
  return [
    helmet({ contentSecurityPolicy: csp }),
    (req, res, next) => {
      res.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=(), payment=()");
      if (req.path.startsWith("/api/") && req.method !== "GET") res.setHeader("Cache-Control", "no-store");
      next();
    },
  ];
}
