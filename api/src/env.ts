import { z } from "zod";

/**
 * Environment, validated once at boot.
 *
 * The alternative — reading process.env at the point of use — means a missing
 * RESEND_API_KEY surfaces as a failed send at 19:00 to a user who was expecting
 * an email, rather than as a crash on deploy where someone is watching. Fail
 * loudly, early, in the place where it is cheap.
 */
const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  RESEND_API_KEY: z.string().min(1, "RESEND_API_KEY is required"),
  MAIL_FROM: z.string().min(1),
  MAIL_TO_OWNER: z.string().email(),
  SITE_URL: z.string().url(),
  API_URL: z.string().url(),
  TOKEN_SECRET: z.string().min(16, "TOKEN_SECRET must be at least 16 chars"),
  CRON_SECRET: z.string().min(8),
  PORT: z.coerce.number().int().positive().default(8787)
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const lines = parsed.error.issues.map((i) => `  · ${i.path.join(".")}: ${i.message}`);
  console.error("\nenvironment is not usable:\n" + lines.join("\n") + "\n");
  process.exit(1);
}

export const env = parsed.data;
