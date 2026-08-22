import { Hono } from "hono";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";
import { env } from "./env.js";
import { pool } from "./db.js";
import { reminders } from "./routes/reminders.js";
import { artwork } from "./routes/artwork.js";
import { sweep } from "./jobs/send-reminders.js";

const app = new Hono();

/**
 * CORS is pinned to the site origin rather than "*". These endpoints send email
 * on request; leaving them open to any origin means any page on the web can use
 * this service as a way to put mail in someone's inbox from your domain.
 */
const allowed = new Set([env.SITE_URL, "http://localhost:5173", "http://127.0.0.1:5173"]);

app.use(
  "/api/*",
  cors({
    origin: (origin) => (allowed.has(origin) ? origin : null),
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type"],
    maxAge: 86_400
  })
);

/**
 * Rate limit, in memory.
 *
 * In-memory means it resets on deploy and does not span replicas — genuinely
 * weaker than a Redis counter. It is still worth having: it is the difference
 * between someone being able to send a thousand confirmation emails from a loop
 * and being able to send ten. When this service grows past one instance, move
 * the map to Redis; until then the added dependency costs more than it returns.
 */
const HITS = new Map<string, { n: number; resetAt: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 12;

app.use("/api/*", async (c, next) => {
  if (c.req.method !== "POST") return next();

  const ip =
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
    c.req.header("x-real-ip") ??
    "unknown";
  const now = Date.now();
  const entry = HITS.get(ip);

  if (!entry || now > entry.resetAt) {
    HITS.set(ip, { n: 1, resetAt: now + WINDOW_MS });
  } else if (entry.n >= MAX_HITS) {
    return c.json({ error: "Too many attempts just now — try again shortly." }, 429);
  } else {
    entry.n++;
  }

  // Opportunistic cleanup, so the map cannot grow without bound.
  if (HITS.size > 5000) {
    for (const [k, v] of HITS) if (now > v.resetAt) HITS.delete(k);
  }

  return next();
});

app.route("/api/reminders", reminders);
app.route("/api/artwork", artwork);

/** Railway's healthcheck target. Touches the database so a dead pool shows up. */
app.get("/health", async (c) => {
  try {
    await pool.query("SELECT 1");
    return c.json({ ok: true });
  } catch {
    return c.json({ ok: false, error: "database unreachable" }, 503);
  }
});

/**
 * POST /cron/send-reminders
 *
 * For schedulers that call a URL rather than running a command. Guarded by a
 * shared secret in a header — not in the query string, where it would end up in
 * access logs and browser history.
 *
 * If you use Railway's own cron instead, run `npm run send-reminders` and this
 * endpoint can stay unused.
 */
app.post("/cron/send-reminders", async (c) => {
  if (c.req.header("x-cron-secret") !== env.CRON_SECRET) {
    return c.json({ error: "no" }, 401);
  }
  try {
    const result = await sweep();
    return c.json({ ok: true, ...result });
  } catch (err) {
    console.error("cron sweep failed:", err);
    return c.json({ ok: false, error: "sweep failed" }, 500);
  }
});

app.notFound((c) => c.json({ error: "Not found." }, 404));

app.onError((err, c) => {
  // Log the detail, return none of it — error text is where stack traces and
  // connection strings leak into responses.
  console.error("unhandled:", err);
  return c.json({ error: "Something went wrong on our side." }, 500);
});

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`api listening on :${info.port}`);
});

for (const sig of ["SIGTERM", "SIGINT"] as const) {
  process.on(sig, () => {
    void pool.end().finally(() => process.exit(0));
  });
}
