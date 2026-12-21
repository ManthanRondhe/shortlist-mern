import { parseCookie } from "cookie";
import { createHash, randomBytes } from "node:crypto";
import { rateLimit } from "express-rate-limit";

const lifetime = 24 * 60 * 60 * 1000;
const cookieName = "__Host-shortlist";
export function hosted() {
  return process.env.HOSTED_DEMO === "1" || process.env.RENDER === "true";
}
const limiter = rateLimit({
  windowMs: 60000,
  limit: 90,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Retry in a minute." },
});

export function workspace(req, res, next) {
  res.set("Cache-Control", "no-store");
  req.scope = { owner: null };
  if (!hosted()) return next();
  limiter(req, res, (error) => {
    if (error) return next(error);
    if (req.get("Sec-Fetch-Site") === "cross-site")
      return res.status(403).json({ error: "Open the demo directly." });
    let token = parseCookie(req.headers.cookie || "")[cookieName];
    if (!/^[a-f0-9]{64}$/.test(token || "")) {
      if (req.method !== "GET")
        return res
          .status(401)
          .json({ error: "Enable cookies and reload the demo." });
      token = randomBytes(32).toString("hex");
    }
    res.cookie(cookieName, token, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: lifetime,
      path: "/",
    });
    req.scope = {
      owner: createHash("sha256").update(token).digest("hex"),
      expiresAt: { $gt: new Date() },
    };
    req.expiry = new Date(Date.now() + lifetime);
    next();
  });
}
