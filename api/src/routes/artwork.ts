import { Hono } from "hono";
import { z } from "zod";
import { query } from "../db.js";
import { env } from "../env.js";
import { send } from "../email/send.js";
import { artworkReceiptEmail, artworkForwardEmail } from "../email/templates.js";

export const artwork = new Hono();

const input = z.object({
  email: z.string().email().max(320),
  artistName: z.string().min(1).max(80),
  title: z.string().min(1).max(120),
  imageUrl: z
    .string()
    .url()
    .max(2000)
    // https only. An http link on a https site is a mixed-content block, and a
    // data: or javascript: URL in a field that later becomes an <img src> or a
    // link in the owner's inbox is not something to accept politely.
    .refine((u) => u.startsWith("https://"), "The image link must start with https."),
  description: z.string().max(600).optional(),
  domainSlug: z
    .string()
    .max(40)
    .regex(/^[a-z0-9-]*$/, "Unrecognised domain.")
    .optional(),
  licence: z.enum(["cc0", "cc-by", "permission-site-only"]),
  confirmsOwnWork: z.literal(true, {
    errorMap: () => ({ message: "Please confirm this is your own work." })
  })
});

/**
 * POST /api/artwork/submit
 *
 * Stores the offer, emails the owner, and sends the artist a receipt. The
 * receipt matters: someone who hands over their work and hears nothing assumes
 * it vanished, and the licence they picked is worth restating in writing while
 * it is fresh.
 *
 * The owner's copy sets replyTo to the artist, so answering is one keystroke
 * rather than a copy-paste out of a database.
 */
artwork.post("/submit", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = input.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid submission." }, 400);
  }

  const a = parsed.data;
  const email = a.email.trim().toLowerCase();

  // Cheap flood guard: five pending offers from one address is plenty.
  const [pending] = await query<{ n: string }>(
    `SELECT count(*)::text AS n FROM artwork_submission
      WHERE lower(email) = lower($1) AND status = 'pending'`,
    [email]
  );
  if (Number(pending?.n ?? 0) >= 5) {
    return c.json(
      { error: "You already have several submissions waiting. Give those a chance first." },
      429
    );
  }

  await query(
    `INSERT INTO artwork_submission
       (email, artist_name, title, image_url, description, domain_slug, licence, confirms_own_work)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      email,
      a.artistName.trim(),
      a.title.trim(),
      a.imageUrl.trim(),
      a.description?.trim() ?? null,
      a.domainSlug || null,
      a.licence,
      a.confirmsOwnWork
    ]
  );

  // The row is already saved, so a mail failure loses a notification, not the
  // submission. Both sends are attempted regardless of the other's outcome.
  const forward = artworkForwardEmail({ ...a, email });
  await send({ to: env.MAIL_TO_OWNER, ...forward, replyTo: email });

  const receipt = artworkReceiptEmail(a.artistName.trim(), a.title.trim());
  await send({ to: email, ...receipt });

  return c.json({
    message: "Got it — you'll hear back either way before anything is published."
  });
});
